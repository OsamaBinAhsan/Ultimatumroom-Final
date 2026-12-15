import { test } from "node:test";
import assert from "node:assert/strict";
import { isoWeekId, weekEndsAt, previousWeekId, PAYOUT_TIERS } from "../lib/platform";

test("ISO week ids", () => {
  assert.equal(isoWeekId(new Date("2026-12-14T00:00:00Z")), "2026-W51");
  assert.equal(isoWeekId(new Date("2027-01-01T12:00:00Z")), "2026-W53");
  assert.equal(isoWeekId(new Date("2026-01-01T12:00:00Z")), "2026-W01");
});

test("board closes Sunday 23:59:59 UTC", () => {
  const end = weekEndsAt(new Date("2026-12-16T10:00:00Z"));
  assert.equal(end.toISOString(), "2026-12-20T23:59:59.999Z");
});

test("previous week", () => {
  assert.equal(previousWeekId(new Date("2026-12-21T00:05:00Z")), "2026-W51");
});

test("payout tiers cover ranks 1 to 10", () => {
  assert.deepEqual(Object.keys(PAYOUT_TIERS).map(Number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
