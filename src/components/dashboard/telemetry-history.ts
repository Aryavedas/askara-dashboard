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
