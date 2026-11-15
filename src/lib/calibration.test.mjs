import assert from "node:assert/strict";
import { parseCalibration } from "./calibration.ts";
import { signCommand } from "./mqtt-command.ts";
import { parseReading } from "../components/dashboard/telemetry-reading.ts";
import { parseDeviceState } from "./mqtt-protocol.ts";

const sample = { active: true, phVoltage: 1.8, tdsVoltage: 0.7, phStable: true, tdsStable: false, ph: [1.6, 1.8, null], tds: [null, null] };
assert.deepEqual(parseCalibration(sample), sample);
assert.deepEqual(parseReading({ timestamp: 1000, calibration: sample }).calibration, sample);
// A negative live ADC reading must remain visible without hiding the other sensor.
const negativeTds = { ...sample, phVoltage: 4.819125, tdsVoltage: -0.254, tdsStable: true };
assert.deepEqual(parseCalibration(negativeTds), { ...negativeTds, tdsStable: false });
assert.equal(parseReading({ timestamp: 1000, calibration: negativeTds }).calibration.tdsVoltage, -0.254);
assert.equal(parseReading({ timestamp: 1000, tds: 12, tdsCalibrated: true, calibration: negativeTds }).tds, undefined);
assert.equal(parseReading({ timestamp: 1000, tds: 12, calibration: { ...sample, tdsVoltage: null } }).tds, undefined);
assert.equal(parseReading({ timestamp: 1000, tds: 0, calibration: { ...sample, tdsVoltage: 0 } }).tds, 0);
assert.equal(parseCalibration({ ...sample, phVoltage: -0.01 }).phStable, false);
assert.equal(parseCalibration({ ...sample, phVoltage: null }).phStable, false);
assert.equal(parseCalibration({ ...sample, tdsVoltage: 0, tdsStable: true }).tdsStable, false);
assert.equal(parseCalibration({ ...sample, tds: [-0.254, null] }), undefined);
assert.equal(parseCalibration({ ...sample, tdsVoltage: -7 }), undefined);
assert.equal(parseDeviceState({ timestamp: 1000, activeOutput: null, autoFillEnabled: false, fillTimedOut: false, calibrationActive: "true" }), null);
for (const value of [null, {}, { ...sample, active: "true" }, { ...sample, phVoltage: Infinity }, { ...sample, ph: [1, 2] }, { ...sample, tds: ["0.7", null] }]) assert.equal(parseCalibration(value), undefined);
for (const output of ["cal-start", "cal-end", "cal-ph401", "cal-ph686", "cal-ph918", "cal-tds500", "cal-tds1000", "cal-tds265"]) {
  const command = signCommand({ id: "a".repeat(32), output }, "test-key", 1000);
  assert.equal(command.durationMs, 0);
  assert.equal(command.expiresAt, 11000);
}
assert.equal(signCommand({ id: "a".repeat(32), output: "cal-arbitrary" }, "test-key"), null);
console.log("Calibration payloads and signed commands passed");

assert.equal(parseCalibration({ ...sample, tdsReferenceVoltage: -1 }), undefined);
assert.equal(parseCalibration({ ...sample, tdsReferenceVoltage: 0.2825 }).tdsReferenceVoltage, 0.2825);
