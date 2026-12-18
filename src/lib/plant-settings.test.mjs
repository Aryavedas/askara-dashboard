import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { DEFAULT_PROFILE, parsePlantProfile, parsePlantState, sensorBounds } from "./plant-settings.ts";
import { signCommand } from "./mqtt-command.ts";
import { parseDeviceState } from "./mqtt-protocol.ts";
import { imageType, MAX_IMAGE_BYTES } from "./plant-image.ts";

assert.deepEqual(parsePlantProfile(DEFAULT_PROFILE), DEFAULT_PROFILE);
for (const patch of [{ phMax: 5 }, { tdsMax: 1060 }, { mixSeconds: 3 }, { tempMin: NaN }, { liters: "40" }, { autoFill: "yes" }, { name: " ", id: "bad/id" }, { imageUrl: "javascript:alert(1)" }, { imageUrl: "https://example.com/\nimage" }]) assert.equal(parsePlantProfile({ ...DEFAULT_PROFILE, ...patch }), null);
const state = { revision: 1, activeId: "kangkung", profiles: [DEFAULT_PROFILE], armed: false, reason: "Manual" };
assert.deepEqual(parsePlantState(state), state);
const compact = { ...state, profiles: undefined };
assert.equal(parsePlantState(compact), undefined);
assert.deepEqual(parsePlantState(compact, state), state);
assert.equal(parsePlantState({ ...compact, revision: 2 }, state), undefined);
for (const patch of [{ revision: 0 }, { profiles: [DEFAULT_PROFILE, DEFAULT_PROFILE] }, { activeId: "absent" }, { armed: "true" }]) assert.equal(parsePlantState({ ...state, ...patch }), undefined);
assert.deepEqual(sensorBounds(DEFAULT_PROFILE, "tds"), { min: 1050, max: 1400 });
const settings = { revision: 1, profile: { ...DEFAULT_PROFILE, mode: "automatic", autoTds: true, imageUrl: "https://example.com/plant.jpg" } };
const command = signCommand({ id: "a".repeat(32), output: "profile-set", settings }, "key", 1000);
assert.equal(command.durationMs, 0);
assert.deepEqual(JSON.parse(command.settings), settings);
assert.equal(command.signature, createHmac("sha256", "key").update(`${command.id}|profile-set|0|11000|${command.settings}`).digest("hex"));
assert.equal(signCommand({ id: "c".repeat(32), output: "a" }, "key", 1000).durationMs, 0); // manual dosing stays on until toggled off
assert.equal(signCommand({ id: "c".repeat(32), output: "valve-in" }, "key", 1000).durationMs, 0); // manual valves stop on the next click
for (const output of ["tds-mode-one", "tds-mode-three"]) assert.equal(signCommand({ id: "d".repeat(32), output }, "key", 1000).durationMs, 0);
assert.notEqual(command.signature, createHmac("sha256", "key").update(`${command.id}|profile-set|0|11000|${command.settings.replace('"revision":1', '"revision":2')}`).digest("hex"));
assert.equal(signCommand({ id: "a".repeat(32), output: "profile-set" }, "key"), null);
for (const [output, mode] of [["mode-auto", "automatic"], ["mode-manual", "manual"]]) {
  const signed = signCommand({ id: "b".repeat(32), output, settings: { ...settings, profile: { ...settings.profile, mode } } }, "key", 1000);
  assert.equal(signed.durationMs, 0);
  assert.equal(signed.signature, createHmac("sha256", "key").update(`${signed.id}|${output}|0|11000|${signed.settings}`).digest("hex"));
}
assert.equal(signCommand({ id: "a".repeat(32), output: "mode-manual", settings }, "key"), null);
assert(signCommand({ id: "a".repeat(32), output: "profile-set", settings: { ...settings, profile: { ...settings.profile, dailyMl: 0 } } }, "key"));
assert(Buffer.byteLength(JSON.stringify(command)) < 2048);
const fullState = { ...state, profiles: Array.from({ length: 8 }, (_, i) => ({ ...DEFAULT_PROFILE, id: `plant-${i}`, name: "Tanaman".repeat(6), imageUrl: `https://example.com/${"a".repeat(220)}` })), activeId: "plant-0" };
assert(parsePlantState(fullState));
assert(Buffer.byteLength(JSON.stringify(fullState)) < 8192);
const packet = { timestamp: 1000, activeOutput: null, autoFillEnabled: false, fillTimedOut: false, plants: state };
assert.deepEqual(parseDeviceState(packet), packet);
assert.deepEqual(parseDeviceState({ ...packet, plants: compact }, state), packet);
assert.equal(parseDeviceState({ ...packet, plants: { ...state, activeId: "missing" } }), null);
assert.equal(imageType(Uint8Array.from([255, 216, 255, ...Array(9).fill(0)])), "image/jpeg");
assert.equal(imageType(new TextEncoder().encode("<svg><script>bad</script></svg>")), null);
assert.equal(imageType(new Uint8Array(MAX_IMAGE_BYTES + 1)), null);
console.log("Plant profiles, shared state, signed settings and image validation passed");
