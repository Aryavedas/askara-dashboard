export function validateTelemetry(value: unknown, now = Date.now(), maxAgeMs = 300000) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  if (typeof data.timestamp !== "number" || !Number.isFinite(data.timestamp) || data.timestamp < now - maxAgeMs || data.timestamp > now + 10000) return null;
  if (typeof data.phCalibrated !== "boolean" || typeof data.tdsCalibrated !== "boolean") return null;
  for (const [key, min, max] of [["ph", 0, 14], ["tds", 0, 10000], ["temperature", -55, 125]] as const) {
    const n = data[key];
    if (n !== undefined && n !== null && (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max)) return null;
  }
  if (data.waterFull !== undefined && data.waterFull !== null && typeof data.waterFull !== "boolean") return null;
  return {
    device_id: "esp32-01",
    recorded_at: new Date(data.timestamp).toISOString(),
    ph: data.phCalibrated ? data.ph ?? null : null,
    tds: data.tds ?? null,
    temperature: data.temperature ?? null,
    water_full: data.waterFull ?? null,
    ph_calibrated: data.phCalibrated,
    tds_calibrated: data.tdsCalibrated,
  };
}
