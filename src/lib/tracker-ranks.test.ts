import test from "node:test";
import assert from "node:assert/strict";
import { getTrackerRank, nextRank, TRACKER_RANKS } from "./tracker-ranks";

test("maps completed hit days to reward ranks", () => {
  assert.equal(getTrackerRank(1), "Noob");
  assert.equal(getTrackerRank(3), "Novice");
  assert.equal(getTrackerRank(7), "Average");
  assert.equal(getTrackerRank(14), "Good");
  assert.equal(getTrackerRank(30), "Pro");
  assert.equal(getTrackerRank(60), "Beast");
  assert.equal(getTrackerRank(100), "Gigachad");
});

test("calculates progress to the next rank", () => {
  assert.deepEqual(nextRank(1), { name: "Novice", remaining: 2 });
  assert.deepEqual(nextRank(100), null);
});

test("rank boundaries and next-rank progress agree with the displayed ladder", () => {
  for (const [index, rank] of TRACKER_RANKS.entries()) {
    assert.equal(getTrackerRank(rank.minimumHits), rank.name);
    if (index > 0) {
      assert.equal(getTrackerRank(rank.minimumHits - 1), TRACKER_RANKS[index - 1].name);
      assert.deepEqual(nextRank(rank.minimumHits - 1), { name: rank.name, remaining: 1 });
    }
  }
});
