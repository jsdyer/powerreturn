import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../web/model.mjs";
test("offsets, ambiguous clocks, direction and additional places", () => {
  assert.ok(Number.isNaN(M.eastern("2026-11-01T01:30")));
  assert.ok(Number.isNaN(M.eastern("2026-03-08T02:30")));
  assert.equal(M.eastern("2026-12-03T10:00"), M.explicit("2026-12-03T15:00Z"));
  assert.match(M.difference(60000, 0), /earlier/);
  assert.match(M.difference(0, 60000), /later/);
  assert.equal(M.nearest({ lat: 50, lon: -70 }, [["A", 50, -70, 1]]).name, "A");
});
