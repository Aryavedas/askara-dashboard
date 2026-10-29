import assert from "node:assert/strict";
import { tdsPeriods } from "./tds-periods.ts";
const point = (timestamp, tds) => ({ timestamp, tds, tdsCalibrated: true });
assert.equal(tdsPeriods([]).every(period => period.tds === undefined), true);
const periods = tdsPeriods([
  point("2026-10-28T20:59:00Z", 600), // 03:59 WIB
  point("2026-10-28T21:00:00Z", 800), // 04:00 WIB
  point("2026-10-28T22:00:00Z", 1000),
]);
assert.equal(periods.length, 6);
assert.equal(periods[0].tds, 600);
assert.equal(periods[1].tds, 900);
assert.equal(periods[2].tds, undefined);
assert.equal(periods[5].time, "20–24");
const midnight = tdsPeriods([point("2026-10-29T16:59:00Z", 700), point("2026-10-29T17:00:00Z", 900)]);
assert.equal(midnight[0].tds, 900);
assert.equal(midnight[5].tds, undefined);
console.log("Four-hour WIB periods passed");
