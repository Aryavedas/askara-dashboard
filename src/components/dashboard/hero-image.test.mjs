import assert from "node:assert/strict";
import { heroImageAt } from "./hero-image.ts";

for (const [time, image] of [
  ["2026-10-26T21:59:00Z", "malam"], // 04:59 WIB
  ["2026-10-26T22:00:00Z", "pagi"],  // 05:00 WIB
  ["2026-10-27T07:59:00Z", "pagi"],  // 14:59 WIB
  ["2026-10-27T08:00:00Z", "sore"],  // 15:00 WIB
  ["2026-10-27T11:00:00Z", "malam"], // 18:00 WIB
]) {
  assert.equal(heroImageAt(new Date(time)), `/greenhouse-hero-wide-${image}.png`);
}
