export const MQTT_ROOT = "aksara/esp32-01";
export const OUTPUTS = ["a", "b", "up", "down", "valve-in", "valve-out", "stop", "auto-on", "auto-off"] as const;
export type Output = typeof OUTPUTS[number];
export type DeviceState = { timestamp: number; activeOutput: string | null; autoFillEnabled: boolean; fillTimedOut: boolean };

export function validCommand(value: unknown): value is { id: string; output: Output } {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return typeof data.id === "string" && /^[a-f0-9]{32}$/.test(data.id) && OUTPUTS.includes(data.output as Output);
}

export function parseDeviceState(value: unknown, now = Date.now()): DeviceState | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.timestamp !== "number" || !Number.isFinite(data.timestamp) || data.timestamp < now - 20000 || data.timestamp > now + 10000 ||
      typeof data.autoFillEnabled !== "boolean" || typeof data.fillTimedOut !== "boolean" ||
      (data.activeOutput !== null && !OUTPUTS.slice(0, 6).some(output => output === data.activeOutput))) return null;
  return data as DeviceState;
}
