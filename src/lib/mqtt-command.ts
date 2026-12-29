import { createHmac, timingSafeEqual } from "node:crypto";
import { validCommand } from "./mqtt-protocol.ts";
import { parseProfileDelete, parseProfileUpdate } from "./plant-settings.ts";

export function authorizeControl(header: string | null, password: string | undefined) {
  if (!password) return false;
  const a = Buffer.from(header ?? "");
  const b = Buffer.from(`Bearer ${password}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signCommand(value: unknown, secret: string, now = Date.now()) {
  if (!validCommand(value)) return null;
  let settings: string | undefined;
  if (value.output === "profiles-delete") {
    const deletion = parseProfileDelete((value as Record<string, unknown>).settings);
    if (!deletion) return null;
    settings = JSON.stringify(deletion);
  }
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
  if (value.output === "wifi-config") {
    const input = (value as Record<string, unknown>).settings;
    if (!input || typeof input !== "object") return null;
    const { ssid, password } = input as Record<string, unknown>;
    if (typeof ssid !== "string" || typeof password !== "string") return null;
    const ssidBytes = Buffer.byteLength(ssid, "utf8");
    const passwordBytes = Buffer.byteLength(password, "utf8");
    if (ssidBytes < 1 || ssidBytes > 32 || passwordBytes > 63 || (passwordBytes > 0 && passwordBytes < 8) || /[\u0000-\u001f\u007f]/.test(ssid) || /[\u0000-\u001f\u007f]/.test(password)) return null;
    settings = JSON.stringify({ ssid, password });
  }
  const command = { id: value.id, output: value.output, durationMs: ["a", "b", "ab", "up", "down", "valve-out", "stop", "tds-mode-one", "tds-mode-three", "profile-set", "profiles-delete", "mode-auto", "mode-manual", "wifi-config"].includes(value.output) || value.output.startsWith("cal-") ? 0 : 2000, expiresAt: now + 10000, ...(settings ? { settings } : {}) };
  const canonical = `${command.id}|${command.output}|${command.durationMs}|${command.expiresAt}${settings ? `|${settings}` : ""}`;
  return { ...command, signature: createHmac("sha256", secret).update(canonical).digest("hex") };
}
