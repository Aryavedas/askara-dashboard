import { parsePlantState, type PlantState } from "./plant-settings.ts";

export const MQTT_ROOT = "aksara/esp32-01";
export const OUTPUTS = ["a", "b", "up", "down", "valve-out", "ab", "stop", "cal-start", "cal-end", "cal-ph401", "cal-ph686", "cal-ph918", "cal-phreset", "cal-tds500", "cal-tds1000", "cal-tdsref", "cal-tds-one", "tds-mode-one", "tds-mode-three", "profile-set", "profiles-delete", "mode-auto", "mode-manual", "wifi-config"] as const;
export type CommandSettings = import("./plant-settings").ProfileUpdate | import("./plant-settings").ProfileDelete | { referencePpm: number } | { ssid: string; password: string };
export type Output = typeof OUTPUTS[number];
export type DeviceState = { timestamp: number; activeOutput: string | null; activeOutputs?: string[]; calibrationActive?: boolean; plants?: PlantState };

export function validCommand(value: unknown): value is { id: string; output: Output } {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return typeof data.id === "string" && /^[a-f0-9]{32}$/.test(data.id) && OUTPUTS.includes(data.output as Output);
}

export function parseDeviceState(value: unknown, previousPlants?: PlantState): DeviceState | null {
  if (!value || typeof value !== "object") return null;
  const data = { ...value } as Record<string, unknown>;
  if (typeof data.timestamp !== "number" || !Number.isFinite(data.timestamp) || data.timestamp <= 0 || data.timestamp > 8640000000000000 ||
      (data.calibrationActive !== undefined && typeof data.calibrationActive !== "boolean") ||
      (data.activeOutputs !== undefined && (!Array.isArray(data.activeOutputs) || data.activeOutputs.some(output => !["a", "b", "up", "down", "valve-out", "ab", "valve-in"].includes(output as Output)))) ||
      (data.activeOutput !== null && !["a", "b", "up", "down", "valve-out", "ab", "valve-in"].some(output => output === data.activeOutput))) return null;
  if (data.activeOutput === "valve-in") data.activeOutput = null;
  if (Array.isArray(data.activeOutputs) && data.activeOutputs.includes("valve-in")) data.activeOutputs = data.activeOutputs.filter(output => output !== "valve-in");
  if (data.plants !== undefined) {
    const plants = parsePlantState(data.plants, previousPlants);
    if (!plants) return null;
    return { ...data, plants } as DeviceState;
  }
  return data as DeviceState;
}
