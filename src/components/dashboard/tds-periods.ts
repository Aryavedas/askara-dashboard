import type { Reading } from "./telemetry-reading";

export function tdsPeriods(readings: Reading[]) {
  const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" });
  const hour = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hourCycle: "h23" });
  const latest = readings.at(-1);
  const date = latest ? day.format(new Date(latest.timestamp)) : "";
  const buckets = Array.from({ length: 6 }, () => ({ sum: 0, count: 0, calibrated: true }));
  for (const point of readings) {
    if (point.tds === undefined) continue;
    const time = new Date(point.timestamp);
    if (day.format(time) !== date) continue;
    const bucket = buckets[Math.floor(Number(hour.format(time)) / 4)];
    bucket.sum += point.tds;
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
      calibrated: bucket.count > 0 && bucket.calibrated,
    };
  });
}
