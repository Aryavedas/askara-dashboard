import { createHmac, timingSafeEqual } from "node:crypto";
import { validCommand } from "./mqtt-protocol.ts";

export function authorizeControl(header: string | null, password: string | undefined) {
  if (!password || password.length < 24) return false;
  const a = Buffer.from(header ?? "");
  const b = Buffer.from(`Bearer ${password}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function signCommand(value: unknown, secret: string, now = Date.now()) {
  if (!validCommand(value)) return null;
  const command = { id: value.id, output: value.output, durationMs: ["stop", "auto-on", "auto-off"].includes(value.output) ? 0 : 2000, expiresAt: now + 10000 };
  const canonical = `${command.id}|${command.output}|${command.durationMs}|${command.expiresAt}`;
  return { ...command, signature: createHmac("sha256", secret).update(canonical).digest("hex") };
}
