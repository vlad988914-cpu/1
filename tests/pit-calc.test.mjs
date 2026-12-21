import test from "node:test";
import assert from "node:assert/strict";
import { pitEstimate, pitNote, parseSize } from "../shared/pit-calc.js";

test("pit volume, loose soil and truck trips", () => {
  const r = pitEstimate({ length: "10", width: "8", depth: "2", soil: "loam", truck: 20 });
  assert.equal(r.volume, 160);
  assert.equal(r.loose, 200);
  assert.equal(r.mass, 272);
  assert.equal(r.trips, 15); // 200/14 = 14.3 рейсу за об’ємом, 272/20 = 13.6 за вагою
  assert.match(pitNote(r, true), /10 × 8 × 2 м, ≈ 160 м³.*рейсів по 20 т: ≈ 15\./);
  assert.match(pitNote(r, false), /Без вивозу/);
});
test("weight limits the trip when the body is not the constraint", () => {
  assert.equal(pitEstimate({ length: 10, width: 10, depth: 1, soil: "sand", truck: 10 }).trips, 16);
});
test("comma decimals work and nonsense gives no result", () => {
  assert.equal(parseSize("1,5"), 1.5);
  for (const v of ["", "0", "-2", "abc", "1e3", "5000"]) assert.equal(pitEstimate({ length: v, width: 1, depth: 1 }), null);
});
