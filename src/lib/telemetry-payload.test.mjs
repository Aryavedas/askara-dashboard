import assert from "node:assert/strict";
import { validateTelemetry } from "./telemetry-payload.ts";
const now = Date.now();
const payload = { timestamp: now, ph: 6.2, tds: 821.5, temperature: 26, phCalibrated: true, tdsCalibrated: true };
assert.equal(validateTelemetry(payload, now).ph, 6.2);
assert.equal(validateTelemetry({ ...payload, phCalibrated: false }, now).ph, null);
for (const patch of [{ ph: 20 }, { tds: "821" }, { temperature: NaN }, { timestamp: now - 300001 }, { timestamp: now + 10001 }, { waterFull: "true" }, { phCalibrated: "true" }]) {
  assert.equal(validateTelemetry({ ...payload, ...patch }, now), null);
}
assert.equal(validateTelemetry(null), null);
assert.equal(validateTelemetry({ ...payload, device_id: "intruder" }, now).device_id, "esp32-01");
console.log("Ingest validation passed");
assert.equal(validateTelemetry({...payload,timestamp:now-3600000},now,86400000).tds,821.5);
assert.equal(validateTelemetry({...payload,timestamp:now-86400001},now,86400000),null);
