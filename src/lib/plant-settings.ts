export type PlantProfile = {
  id: string; name: string; imageUrl: string;
  mode: "manual" | "automatic";
  phMin: number; phMax: number; tdsMin: number; tdsMax: number;
  tempMin: number; tempMax: number; liters: number;
  tdsScale: number; // Retained for saved ESP32 profile compatibility; not used for calibrated ppm.
  autoPh: boolean; autoTds: boolean;
  mixSeconds: number; abDoseMl: number; phDoseMl: number; dailyMl: number;
  flowA: number; flowB: number; flowUp: number; flowDown: number;
  limitAbMinutes: number; limitUpMinutes: number; limitDownMinutes: number;
};
export type PumpUsage = { clockReady: boolean; day: number; abMs: number; upMs: number; downMs: number };
export type PlantState = { budget?: PumpUsage; revision: number; activeId: string; profiles: PlantProfile[]; armed: boolean; reason: string };
export type ProfileUpdate = { revision: number; profile: PlantProfile };
export type ProfileDelete = { revision: number; ids: string[] };
export const MAX_PROFILES = 8;
export const DEFAULT_PROFILE: PlantProfile = {
  id: "kangkung", name: "Kangkung", imageUrl: "", mode: "manual",
  phMin: 5.5, phMax: 6.5, tdsMin: 1050, tdsMax: 1400, tempMin: 20, tempMax: 30,
  tdsScale: 500, liters: 40, autoPh: false, autoTds: false,
  mixSeconds: 180, abDoseMl: 1, phDoseMl: 0.25, dailyMl: 50,
  flowA: 100, flowB: 100, flowUp: 100, flowDown: 100,
  limitAbMinutes: 10, limitUpMinutes: 2, limitDownMinutes: 2,
};
// Used only before a profile has been received from the device.
export const LEGACY_TARGETS: PlantProfile = { ...DEFAULT_PROFILE, tdsMin: 750, tdsMax: 900 };

export function parsePlantProfile(value: unknown): PlantProfile | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const p: Record<string, unknown> = { ...raw, limitAbMinutes: raw.limitAbMinutes ?? 10, limitUpMinutes: raw.limitUpMinutes ?? 2, limitDownMinutes: raw.limitDownMinutes ?? 2 };
  for (const key of ["limitAbMinutes", "limitUpMinutes", "limitDownMinutes"] as const)
    if (!Number.isSafeInteger(p[key]) || (p[key] as number) < 0 || (p[key] as number) > 1440) return null;
  const imageUrl = p.imageUrl ?? "";
  if (typeof imageUrl !== "string" || new TextEncoder().encode(imageUrl).length > 256 || (imageUrl !== "" && !/^https:\/\/[^\s\u0000-\u001f\u007f]+$/.test(imageUrl))) return null;
  if (typeof p.id !== "string" || !/^[a-z0-9-]{1,16}$/.test(p.id) || typeof p.name !== "string" || p.name.trim() !== p.name || !p.name || new TextEncoder().encode(p.name).length > 48 || /[\u0000-\u001f\u007f]/.test(p.name)) return null;
  if (!["manual", "automatic"].includes(p.mode as string) || ![500, 700].includes(p.tdsScale as number)) return null;
  for (const key of ["autoPh", "autoTds"]) if (typeof p[key] !== "boolean") return null;
  for (const [key, min, max] of [
    ["phMin", 3, 9], ["phMax", 3, 9], ["tdsMin", 100, 5000], ["tdsMax", 100, 5000],
    ["tempMin", 5, 40], ["tempMax", 5, 40], ["liters", 1, 1000],
    ["mixSeconds", 60, 3600], ["abDoseMl", 0, 10], ["phDoseMl", 0, 10], ["dailyMl", 0, 500],
    ["flowA", 0, 1000], ["flowB", 0, 1000], ["flowUp", 0, 1000], ["flowDown", 0, 1000],
  ] as const) if (typeof p[key] !== "number" || !Number.isFinite(p[key]) || p[key] < min || p[key] > max) return null;
  const profile = p as PlantProfile;
  if (profile.phMax - profile.phMin < 0.09 || profile.tdsMax - profile.tdsMin < 50 || profile.tempMax <= profile.tempMin || !Number.isInteger(profile.mixSeconds)) return null;
  return Object.fromEntries(Object.keys(DEFAULT_PROFILE).map(key => [key, key === "imageUrl" ? imageUrl : p[key]])) as PlantProfile;
}

export function parsePlantState(value: unknown, previous?: PlantState): PlantState | undefined {
  if (!value || typeof value !== "object") return;
  const s = value as Record<string, unknown>;
  const list = s.profiles === undefined ? (previous?.revision === s.revision && previous?.activeId === s.activeId ? previous?.profiles : undefined) : s.profiles;
  if (!Number.isSafeInteger(s.revision) || (s.revision as number) < 1 || (s.revision as number) > 2147483646 || typeof s.activeId !== "string" || typeof s.armed !== "boolean" || typeof s.reason !== "string" || s.reason.length > 180 || !Array.isArray(list) || list.length > MAX_PROFILES) return;
  const profiles = list.map(parsePlantProfile);
  if (profiles.some(p => !p) || new Set(profiles.map(p => p!.id)).size !== profiles.length || (s.activeId === "" ? s.armed : !profiles.some(p => p!.id === s.activeId))) return;
  const b = s.budget as Record<string, unknown> | undefined;
  let budget: PumpUsage | undefined;
  if (b && typeof b.clockReady === "boolean" && ["day", "abMs", "upMs", "downMs"].every(k => Number.isSafeInteger(b[k]) && (b[k] as number) >= 0))
    budget = b as PumpUsage;
  return { ...(budget ? { budget } : {}), revision: s.revision as number, activeId: s.activeId, armed: s.armed, reason: s.reason, profiles: profiles as PlantProfile[] };
}

export function parseProfileUpdate(value: unknown): ProfileUpdate | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Record<string, unknown>;
  const profile = parsePlantProfile(s.profile);
  return profile && Number.isSafeInteger(s.revision) && (s.revision as number) >= 1 && (s.revision as number) <= 2147483646 ? { revision: s.revision as number, profile } : null;
}

export function activePlant(state?: PlantState): PlantProfile | undefined { return state?.profiles.find(p => p.id === state.activeId); }
export function parseProfileDelete(value: unknown): ProfileDelete | null {
  if (!value || typeof value !== "object") return null;
  const s = value as Record<string, unknown>;
  if (!Number.isSafeInteger(s.revision) || (s.revision as number) < 1 || (s.revision as number) > 2147483646 || !Array.isArray(s.ids) || !s.ids.length || s.ids.length > MAX_PROFILES || s.ids.some(id => typeof id !== "string" || !/^[a-z0-9-]{1,16}$/.test(id)) || new Set(s.ids).size !== s.ids.length) return null;
  return { revision: s.revision as number, ids: s.ids as string[] };
}
export function sensorBounds(p: PlantProfile, key: "ph" | "tds" | "temperature") {
  return key === "ph" ? { min: p.phMin, max: p.phMax } : key === "tds" ? { min: p.tdsMin, max: p.tdsMax } : { min: p.tempMin, max: p.tempMax };
}
