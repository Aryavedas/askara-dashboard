import type { Reading } from "./telemetry-reading";

export function todayStart() {
  const date = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  return Date.parse(`${date}T00:00:00+07:00`);
}

export function mergeHistory(points: Reading[], start: number): Reading[] {
  const minutes = new Map<number, Reading>();
  for (const point of points.sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))) {
    const timestamp = Date.parse(point.timestamp);
    if (timestamp < start || timestamp >= start + 86400000) continue;
    const minute = Math.floor(timestamp / 60000);
    if (!minutes.has(minute)) minutes.set(minute, point);
  }
  return [...minutes.values()];
}

export const DAY = 86400000;
export const wibDate = (ms: number) => new Date(ms + 7 * 3600000).toISOString().slice(0, 10);
export const periods = {
  today: "Hari ini", yesterday: "Kemarin", week: "7 hari terakhir", month: "30 hari terakhir",
  custom: "Rentang tanggal", six: "6 jam terakhir hari ini", hour: "1 jam terakhir hari ini",
};
export type Period = keyof typeof periods;

export function historyRange(period: Period, now: number, from: string, to: string) {
  const midnight = (date: string) => Date.parse(date + "T00:00:00+07:00");
  const today = midnight(wibDate(now));
  const end = today + DAY;
  switch (period) {
    case "custom": {
      const start = midnight(from), last = midnight(to);
      if (!(start <= last && last <= today) || wibDate(start) !== from || wibDate(last) !== to) return null;
      return { start, end: last + DAY };
    }
    case "yesterday": return { start: today - DAY, end: today };
    case "week": return { start: end - 7 * DAY, end };
    case "month": return { start: end - 30 * DAY, end };
    case "hour":
    case "six": return { start: Math.max(today, now - (period === "hour" ? 1 : 6) * 3600000), end };
    default: return { start: today, end };
  }
}
