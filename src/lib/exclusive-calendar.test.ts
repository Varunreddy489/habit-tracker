import test from "node:test";
import assert from "node:assert/strict";
import { getMonthCalendar } from "./exclusive-calendar";

test("calendar includes leap day and aligns the configured week start", () => {
  const monday = getMonthCalendar("2024-02", 1);
  const sunday = getMonthCalendar("2024-02", 0);

  assert.deepEqual(monday.days.slice(0, 4), [null, null, null, "2024-02-01"]);
  assert.equal(sunday.days.indexOf("2024-02-01"), 4);
  assert.equal(monday.days.at(-1), "2024-02-29");
  assert.equal(monday.days.filter(Boolean).length, 29);
});

test("calendar navigation crosses year boundaries", () => {
  const january = getMonthCalendar("2027-01", 1);
  assert.equal(january.previousMonth, "2026-12");
  assert.equal(january.nextMonth, "2027-02");
  assert.equal(january.days.at(-1), "2027-01-31");
});
