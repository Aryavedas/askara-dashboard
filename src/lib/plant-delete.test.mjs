import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { parseProfileDelete, parsePlantState, DEFAULT_PROFILE } from "./plant-settings.ts";
import { signCommand } from "./mqtt-command.ts";

test("batch deletion is revision-checked and signed including the exact selected IDs", () => {
  const settings = { revision: 8, ids: ["kangkung", "selada"] };
  const command = signCommand({ id: "a".repeat(32), output: "profiles-delete", settings }, "test-key", 1000);
  assert.equal(command.durationMs, 0);
  assert.deepEqual(JSON.parse(command.settings), settings);
  assert.equal(command.signature, createHmac("sha256", "test-key").update(`${command.id}|profiles-delete|0|11000|${command.settings}`).digest("hex"));
});
test("empty, duplicate, oversized or invalid deletion selections are rejected", () => {
  for (const ids of [[], ["a", "a"], ["a/b"], [null], Array.from({length: 9}, (_,i) => `p${i}`)]) {
    assert.equal(parseProfileDelete({ revision: 1, ids }), null);
  }
  assert.equal(parseProfileDelete({ revision: 0, ids: ["a"] }), null);
});
test("deleting active or all plants supports an unarmed empty selection", () => {
  for (const profiles of [[], [DEFAULT_PROFILE]]) {
    const state = { revision: 9, activeId: "", profiles, armed: false, reason: "Belum ada tanaman aktif" };
    assert.deepEqual(parsePlantState(state), state);
    assert.equal(parsePlantState({...state, armed: true}), undefined);
    assert.deepEqual(parsePlantState({...state, profiles: undefined}, state), state);
  }
});
