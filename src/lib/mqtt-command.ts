import { createHmac, timingSafeEqual } from "node:crypto";
import { validCommand } from "./mqtt-protocol.ts";
import { parseProfileUpdate } from "./plant-settings.ts";

export function authorizeControl(header: string | null, password: string | undefined) {
  if (!password) return false;
  const a = Buffer.from(header ?? "");
  const b = Buffer.from(`Bearer ${password}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signCommand(value: unknown, secret: string, now = Date.now()) {
  if (!validCommand(value)) return null;
  let settings: string | undefined;
  if (["profile-set", "mode-auto", "mode-manual"].includes(value.output)) {
    const update = parseProfileUpdate((value as Record<string, unknown>).settings);
    if (!update || (update.profile.mode === "automatic" && !update.profile.autoPh && !update.profile.autoTds)) return null;
    if ((value.output === "mode-auto" && update.profile.mode !== "automatic") || (value.output === "mode-manual" && update.profile.mode !== "manual")) return null;
    settings = JSON.stringify(update);
  }
  if (value.output === "cal-tdsref" || value.output === "cal-tds-one") {
    const input = (value as Record<string, unknown>).settings;
    if (!input || typeof input !== "object") return null;
    const ppm = (input as Record<string, unknown>).referencePpm;
    if (typeof ppm !== "number" || !Number.isFinite(ppm) || ppm < (value.output === "cal-tds-one" ? 1 : 0.01) || ppm > (value.output === "cal-tds-one" ? 5000 : 499.99)) return null;
    settings = JSON.stringify({ referencePpm: ppm });
  }
  const command = { id: value.id, output: value.output, durationMs: ["a", "b", "up", "down", "stop", "auto-on", "auto-off", "tds-mode-one", "tds-mode-three", "profile-set", "mode-auto", "mode-manual"].includes(value.output) || value.output.startsWith("cal-") ? 0 : 2000, expiresAt: now + 10000, ...(settings ? { settings } : {}) };
  const canonical = `${command.id}|${command.output}|${command.durationMs}|${command.expiresAt}${settings ? `|${settings}` : ""}`;
  return { ...command, signature: createHmac("sha256", secret).update(canonical).digest("hex") };
}
