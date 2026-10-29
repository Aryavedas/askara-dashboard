import type { Reading } from "./telemetry-reading";

export function tdsPeriods(readings: Reading[]) {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });
  const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" });
  const latest = readings.at(-1);
  const date = latest ? day.format(new Date(latest.timestamp)) : "";
  return Array.from({ length: 6 }, (_, index) => {
    const samples = readings.filter(point => point.tds !== undefined && day.format(new Date(point.timestamp)) === date && Math.floor(Number(hour.format(new Date(point.timestamp))) / 4) === index);
    const start = String(index * 4).padStart(2, "0");
    const end = String((index + 1) * 4).padStart(2, "0");
    return {
      timestamp: `${date}-${start}`,
      time: `${start}–${end}`,
      tds: samples.length ? samples.reduce((sum, point) => sum + point.tds!, 0) / samples.length : undefined,
      calibrated: samples.length > 0 && samples.every(point => point.tdsCalibrated === true),
    };
  });
}
