import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { authorizeControl, signCommand } from "./mqtt-command.ts";
import { parseDeviceState } from "./mqtt-protocol.ts";
const key = "a".repeat(32);
assert(!authorizeControl(null, key));
assert(authorizeControl("Bearer short", "short"));
assert(authorizeControl("Bearer 1", "1"));
assert(!authorizeControl("Bearer wrong", "short"));
assert(!authorizeControl("Bearer ", ""));
assert(!authorizeControl(null, undefined));
assert(authorizeControl(`Bearer ${key}`, key));
const command = signCommand({ id: "a".repeat(32), output: "a" }, key, 1000);
assert.equal(command.durationMs, 0); // Manual pumps are stopped by clicking the active control again.
const ab = signCommand({ id: "d".repeat(32), output: "ab" }, key, 1000);
assert.equal(ab.durationMs, 0); // Nutrisi A and B are controlled as one simultaneous output.
assert.equal(command.expiresAt, 11000);
assert.equal(command.signature, createHmac("sha256", key).update(`${command.id}|a|0|11000`).digest("hex"));
for (const output of ["a", "b", "up", "down", "valve-out"]) {
  assert.equal(signCommand({ id: "c".repeat(32), output }, key, 1000).durationMs, 0);
}
for (const output of ["valve-in", "auto-on", "auto-off", "cal-level-full", "cal-level-low", "cal-level-reset"]) {
  assert.equal(signCommand({ id: "c".repeat(32), output }, key, 1000), null);
}
assert.deepEqual(parseDeviceState({ timestamp: 1, activeOutput: "valve-in", activeOutputs: ["valve-in", "a"] }), { timestamp: 1, activeOutput: null, activeOutputs: ["a"] });
const wifi = signCommand({ id: "f".repeat(32), output: "wifi-config", settings: { ssid: "Greenhouse", password: "test-pass-123" } }, key, 1000);
assert.equal(wifi.durationMs, 0);
assert.equal(wifi.settings, JSON.stringify({ ssid: "Greenhouse", password: "test-pass-123" }));
assert.equal(signCommand({ id: "e".repeat(32), output: "wifi-config", settings: { ssid: "Greenhouse", password: "short" } }, key), null);
assert.equal(signCommand({ id: "x", output: "a" }, key), null);
assert.equal(signCommand({ id: "a".repeat(32), output: "unknown" }, key), null);
assert.equal(signCommand({ id: "b".repeat(32), output: "stop" }, key).durationMs, 0);
assert.deepEqual(parseDeviceState({ timestamp: 1, activeOutput: "a", autoFillEnabled: true, fillTimedOut: false }), { timestamp: 1, activeOutput: "a", autoFillEnabled: true, fillTimedOut: false });
assert.deepEqual(parseDeviceState({ timestamp: 1, activeOutput: "ab", activeOutputs: ["a", "b"], autoFillEnabled: false, fillTimedOut: false }), { timestamp: 1, activeOutput: "ab", activeOutputs: ["a", "b"], autoFillEnabled: false, fillTimedOut: false });
assert.equal(parseDeviceState({ timestamp: 0, activeOutput: "a", autoFillEnabled: true, fillTimedOut: false }), null);
console.log("MQTT command validation passed");
