export type Calibration = {
  active: boolean;
  phVoltage: number | null;
  tdsVoltage: number | null;
  phStable: boolean;
  tdsStable: boolean;
  ph: (number | null)[];
  tds: (number | null)[];
};

export function parseCalibration(value: unknown): Calibration | undefined {
  if (!value || typeof value !== "object") return;
  const data = value as Record<string, unknown>;
  const voltage = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 6.144);
  if (typeof data.active !== "boolean" || typeof data.phStable !== "boolean" || typeof data.tdsStable !== "boolean" || !voltage(data.phVoltage) || !voltage(data.tdsVoltage) ||
      !Array.isArray(data.ph) || data.ph.length !== 3 || !data.ph.every(voltage) || !Array.isArray(data.tds) || data.tds.length !== 2 || !data.tds.every(voltage)) return;
  return data as Calibration;
}
