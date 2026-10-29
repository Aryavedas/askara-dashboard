import assert from "node:assert/strict";
import { mergeHistory } from "./telemetry-history.ts";
const start = Date.parse("2026-10-29T00:00:00+07:00");
const reading = (offset, tds) => ({ timestamp: new Date(start + offset).toISOString(), tds });
const result = mergeHistory([reading(65000, 900), reading(0, 800), reading(5000, 810), reading(-1, 700), reading(86400000, 1000)], start);
assert.equal(result.length, 2);
assert.equal(result[0].tds, 800);
assert.equal(result[1].tds, 900);
console.log("Minute history and day boundaries passed");
