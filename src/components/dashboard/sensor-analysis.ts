import type { Reading } from "./telemetry-reading";

export type SensorKey = "ph" | "tds" | "temperature";
const physicalBounds = { ph: [0, 14], tds: [0, 10000], temperature: [-55, 125] } as const;
export function measurement(point: Reading, key: SensorKey): number | null {
  const value = point[key];
  if (point.source === "database") return typeof value === "number" && Number.isFinite(value) ? value : null;
  const [min, max] = physicalBounds[key];
  if ((key === "ph" && point.phCalibrated === false) || (key === "tds" && point.tdsCalibrated === false)) return null;
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : null;
}
export function analyzeSensor(points: Reading[], key: SensorKey, min: number, max: number) {
  const values = points.map(p => measurement(p, key)).filter((v): v is number => v !== null).sort((a, b) => a - b);
  const n = values.length;
  const mean = n ? values.reduce((sum, v) => sum + v, 0) / n : null;
  return {
    count: n, missing: points.length - n,
    min: n ? values[0] : null, max: n ? values[n - 1] : null, mean,
    median: n ? (values[Math.floor((n - 1) / 2)] + values[Math.floor(n / 2)]) / 2 : null,
    sd: n > 1 ? Math.sqrt(values.reduce((sum, v) => sum + (v - mean!) ** 2, 0) / (n - 1)) : null,
    below: values.filter(v => v < min).length,
    within: values.filter(v => v >= min && v <= max).length,
    above: values.filter(v => v > max).length,
  };
}
export function minuteCoverage(points: Reading[]) {
  const minutes = [...new Set(points.map(p => Math.floor(Date.parse(p.timestamp) / 60000)).filter(Number.isFinite))].sort((a, b) => a - b);
  return minutes.length ? { recorded: minutes.length, absent: minutes.at(-1)! - minutes[0] + 1 - minutes.length } : { recorded: 0, absent: 0 };
}
export function researchCsv(points: Reading[], context: { profile: string; sensor: string; min: number; max: number; unit: string; simulated: boolean }) {
  const cell = (value: unknown) => {
    let s = value == null ? "" : String(value);
    if (/^[\s]*[=+@-]/.test(s) && typeof value !== "number") s = `'${s}`;
    return `"${s.replaceAll('"', '""')}"`;
  };
  const rows: unknown[][] = [
    ["Perangkat", "esp32-01"], ["Jenis data", context.simulated ? "Simulasi" : "Pengukuran perangkat"],
    ["Profil acuan saat ekspor", context.profile], ["Sensor acuan", context.sensor],
    ["Batas minimum", context.min, context.unit], ["Batas maksimum", context.max, context.unit],
    ["Catatan", "Rekaman database pada periode terpilih. Nilai tersimpan ditampilkan tanpa penyaringan kalibrasi atau pengelompokan ulang. Batas profil memakai pengaturan saat ekspor. Kolom kosong berarti nilai tidak tersedia."],
    ["Waktu UTC", "Waktu WIB (UTC+07:00)", "pH", "TDS (ppm)", "Suhu (C)", "Kalibrasi pH", "Kalibrasi TDS"],
    ...points.map(p => [p.timestamp, new Date(Date.parse(p.timestamp) + 7 * 3600000).toISOString().replace("T", " ").replace("Z", " +07:00"), measurement(p, "ph"), measurement(p, "tds"), measurement(p, "temperature"), p.phCalibrated === undefined ? "Tidak tersedia" : p.phCalibrated ? "Ya" : "Tidak", p.tdsCalibrated === undefined ? "Tidak tersedia" : p.tdsCalibrated ? "Ya" : "Tidak"]),
  ];
  return "\uFEFF" + rows.map(row => row.map(cell).join(",")).join("\r\n");
}
