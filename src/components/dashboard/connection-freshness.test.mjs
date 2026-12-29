import test from "node:test";
import assert from "node:assert/strict";
import { connectionReady, isFresh, receivedAt } from "./connection-freshness.ts";

const now = 1800000000000;
test("recent retained status is immediately usable but expires at its original age", () => {
  const receipt = receivedAt(now - 15000, true, now);
  assert.equal(isFresh(receipt, now), true);
  assert.equal(isFresh(receipt, now + 5000), false);
});
test("stale and future retained packets cannot make an unplugged ESP appear online", () => {
  for (const timestamp of [now - 20000, now - 3600000, now + 6000]) {
    assert.equal(isFresh(receivedAt(timestamp, true, now), now), false);
  }
  assert.equal(isFresh(0, now), false);
});
test("fresh live evidence survives device clock offset and expires during phone suspension", () => {
  const receipt = receivedAt(now - 60000, false, now);
  assert.equal(isFresh(receipt, now), true);
  assert.equal(isFresh(receipt, now + 20000), false);
});

const status = { mqttConnected: true, disconnectedAt: 0, deviceAvailable: true, telemetryAt: now - 60000, stateAt: now - 1000, ackAt: 0 };
test("sensor delay does not disable an ESP that is still reporting its status", () => {
  assert.equal(connectionReady(status, now), true);
});
test("a brief browser reconnect keeps controls available with recent device evidence", () => {
  const reconnecting = { ...status, mqttConnected: false, disconnectedAt: now - 5000 };
  assert.equal(connectionReady(reconnecting, now), true);
  assert.equal(connectionReady({ ...reconnecting, disconnectedAt: now - 12000 }, now), false);
});
test("explicit offline and expired device evidence always disable control", () => {
  assert.equal(connectionReady({ ...status, deviceAvailable: false }, now), false);
  assert.equal(connectionReady({ ...status, stateAt: now - 20000 }, now), false);
});
test("command confirmation is valid device evidence, broker-only connection is not", () => {
  const noData = { ...status, telemetryAt: 0, stateAt: 0 };
  assert.equal(connectionReady(noData, now), false);
  assert.equal(connectionReady({ ...noData, ackAt: now - 1000 }, now), true);
});
