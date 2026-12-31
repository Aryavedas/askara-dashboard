import type { Reading } from "./telemetry-reading";
import { measurement } from "./sensor-analysis.ts";

export function tdsPeriods(readings: Reading[]) {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });
  const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" });
  const latest = readings.filter(p => Number.isFinite(Date.parse(p.timestamp))).reduce<Reading | undefined>((a, p) => !a || Date.parse(p.timestamp) > Date.parse(a.timestamp) ? p : a, undefined);
  const date = latest ? day.format(new Date(latest.timestamp)) : "";
  const buckets = Array.from({ length: 6 }, () => ({ sum: 0, count: 0, calibrated: true }));
  for (const point of readings) {
    const value = measurement(point, "tds");
    if (value === null || !Number.isFinite(Date.parse(point.timestamp))) continue;
    const time = new Date(point.timestamp);
    if (day.format(time) !== date) continue;
    const bucket = buckets[Math.floor(Number(hour.format(time)) / 4)];
    bucket.sum += value;
    bucket.count++;
    bucket.calibrated &&= point.tdsCalibrated === true;
  }
  return buckets.map((bucket, index) => {
    const start = String(index * 4).padStart(2, "0");
    const end = String((index + 1) * 4).padStart(2, "0");
    return {
      timestamp: `${date}-${start}`,
      time: `${start}–${end}`,
      tds: bucket.count ? bucket.sum / bucket.count : undefined,
      count: bucket.count,
      calibrated: bucket.count > 0 && bucket.calibrated,
    };
  });
}

export function tdsPeriodMean(periods: ReturnType<typeof tdsPeriods>) {
  const count = periods.reduce((sum, p) => sum + p.count, 0);
  return count ? periods.reduce((sum, p) => sum + (p.tds ?? 0) * p.count, 0) / count : undefined;
}
