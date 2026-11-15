import { parseCalibration, type Calibration } from "../../lib/calibration.ts";

export type Reading = {
  calibration?: Calibration;
  ph?: number;
  tds?: number;
  temperature?: number;
  waterFull?: boolean;
  phCalibrated?: boolean;
  tdsCalibrated?: boolean;
  timestamp: string;
};
export function parseReading(value: unknown): Reading | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  const timestamp = typeof data.timestamp === "number" ? data.timestamp : NaN;
  if (!Number.isFinite(timestamp) || timestamp <= 0 || timestamp > 8640000000000000) return null;
  const number = (key: string, min: number, max: number) => {
    const n = data[key];
    return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };
  const calibration = parseCalibration(data.calibration);
  return {
    calibration,
    ph: data.phCalibrated === false ? undefined : number("ph", 0, 14),
    tds: calibration && (calibration.tdsVoltage === null || calibration.tdsVoltage < 0) ? undefined : number("tds", 0, 10000),
    temperature: number("temperature", -55, 125),
    waterFull: typeof data.waterFull === "boolean" ? data.waterFull : undefined,
    phCalibrated: data.phCalibrated === true,
    tdsCalibrated: data.tdsCalibrated === true,
    timestamp: new Date(timestamp).toISOString(),
  };
}

export function parseSupabaseReading(row: Record<string, unknown>): Reading | null {
  return parseReading({
    ph: row.ph, tds: row.tds, temperature: row.temperature,
    waterFull: row.water_full, phCalibrated: row.ph_calibrated,
    tdsCalibrated: row.tds_calibrated,
    timestamp: typeof row.recorded_at === "string" ? Date.parse(row.recorded_at) : null,
  });
}
