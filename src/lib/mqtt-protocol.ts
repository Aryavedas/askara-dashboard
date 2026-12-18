import { parsePlantState, type PlantState } from "./plant-settings.ts";

export const MQTT_ROOT = "aksara/esp32-01";
export const OUTPUTS = ["a", "b", "up", "down", "valve-in", "valve-out", "ab", "stop", "auto-on", "auto-off", "cal-start", "cal-end", "cal-ph401", "cal-ph686", "cal-ph918", "cal-phreset", "cal-tds500", "cal-tds1000", "cal-tdsref", "cal-tds-one", "tds-mode-one", "tds-mode-three", "cal-level-full", "cal-level-low", "cal-level-reset", "profile-set", "mode-auto", "mode-manual", "wifi-config"] as const;
export type CommandSettings = import("./plant-settings").ProfileUpdate | { referencePpm: number } | { ssid: string; password: string };
export type Output = typeof OUTPUTS[number];
export type DeviceState = { timestamp: number; activeOutput: string | null; activeOutputs?: string[]; autoFillEnabled: boolean; fillTimedOut: boolean; calibrationActive?: boolean; levelCalibrated?: boolean; levelFullRaw?: number; levelLowRaw?: number; floatRaw?: number; waterLevel?: "Penuh" | "Rendah" | "Belum dikalibrasi" | "Tidak dikenal"; plants?: PlantState };

export function validCommand(value: unknown): value is { id: string; output: Output } {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return typeof data.id === "string" && /^[a-f0-9]{32}$/.test(data.id) && OUTPUTS.includes(data.output as Output);
}

export function parseDeviceState(value: unknown, previousPlants?: PlantState): DeviceState | null {
  if (!value || typeof value !== "object") return null;
  const data = value as Record<string, unknown>;
  if (typeof data.timestamp !== "number" || !Number.isFinite(data.timestamp) || data.timestamp <= 0 || data.timestamp > 8640000000000000 ||
      typeof data.autoFillEnabled !== "boolean" || typeof data.fillTimedOut !== "boolean" ||
      (data.calibrationActive !== undefined && typeof data.calibrationActive !== "boolean") ||
      (data.levelCalibrated !== undefined && typeof data.levelCalibrated !== "boolean") ||
      (data.activeOutputs !== undefined && (!Array.isArray(data.activeOutputs) || data.activeOutputs.some(output => ![...OUTPUTS.slice(0, 6), "ab"].includes(output as Output)))) ||
      (["levelFullRaw", "levelLowRaw", "floatRaw"] as const).some(key => data[key] !== undefined && (!Number.isInteger(data[key]) || (data[key] as number) < -1 || (data[key] as number) > 1)) ||
      (data.waterLevel !== undefined && !["Penuh", "Rendah", "Belum dikalibrasi", "Tidak dikenal"].includes(data.waterLevel as string)) ||
      (data.activeOutput !== null && ![...OUTPUTS.slice(0, 6), "ab"].some(output => output === data.activeOutput))) return null;
  if (data.plants !== undefined) {
    const plants = parsePlantState(data.plants, previousPlants);
    if (!plants) return null;
    return { ...data, plants } as DeviceState;
  }
  return data as DeviceState;
}
