export type Calibration = {
  active: boolean;
  tdsModel?: string;
  tdsOnePointSupported?: boolean;
  tdsReferencePpm?: number | null;
  tdsReferenceVoltage?: number | null;
  tdsFieldPointPpm?: number | null;
  tdsFieldPointVoltage?: number | null;
  tdsSignalValid?: boolean;
  phVoltage: number | null;
  tdsVoltage: number | null;
  phStable: boolean;
  phReady?: boolean;
  phResetSupported?: boolean;
  tdsStable: boolean;
  ph: (number | null)[];
  tds: (number | null)[];
};

export function parseCalibration(value: unknown): Calibration | undefined {
  if (!value || typeof value !== "object") return;
  const data = value as Record<string, unknown>;
  const voltage = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 6.144);
  const liveVoltage = (v: unknown): v is number | null => v === null || (typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= 6.144);
  if (typeof data.active !== "boolean" || typeof data.phStable !== "boolean" || typeof data.tdsStable !== "boolean" || !liveVoltage(data.phVoltage) || !liveVoltage(data.tdsVoltage) ||
      !Array.isArray(data.ph) || data.ph.length !== 3 || !data.ph.every(voltage) || !Array.isArray(data.tds) || data.tds.length !== 2 || !data.tds.every(voltage)) return;
  if (data.tdsReferenceVoltage !== undefined && !voltage(data.tdsReferenceVoltage)) return;
  if (data.tdsReferencePpm != null && (typeof data.tdsReferencePpm !== "number" || !Number.isFinite(data.tdsReferencePpm) || data.tdsReferencePpm <= 0 || data.tdsReferencePpm >= 500)) return;
  if (data.tdsFieldPointPpm != null && (typeof data.tdsFieldPointPpm !== "number" || !Number.isFinite(data.tdsFieldPointPpm) || data.tdsFieldPointPpm < 1 || data.tdsFieldPointPpm > 5000)) return;
  if (data.tdsFieldPointVoltage !== undefined && !voltage(data.tdsFieldPointVoltage)) return;
  if (data.tdsOnePointSupported !== undefined && typeof data.tdsOnePointSupported !== "boolean") return;
  if (data.tdsSignalValid !== undefined && typeof data.tdsSignalValid !== "boolean") return;
  if (data.phReady !== undefined && typeof data.phReady !== "boolean") return;
  if (data.phResetSupported !== undefined && typeof data.phResetSupported !== "boolean") return;
  return { ...data, phStable: data.phStable && data.phVoltage !== null && data.phVoltage > 0, tdsStable: data.tdsStable && data.tdsVoltage !== null && data.tdsVoltage > 0 } as Calibration;
}
