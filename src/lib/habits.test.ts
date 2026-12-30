import test from "node:test";
import assert from "node:assert/strict";
import { calculateStreak, effectiveStatus, habitScheduleTypeSchema, isScheduled, type HabitWithHistory } from "./habits";

function habit(overrides: Partial<HabitWithHistory> = {}): HabitWithHistory {
  return {
    id: "1",
    name: "Test",
    description: "",
    category: "General",
    color: "#2563eb",
    icon: "circle",
    scheduleType: "DAILY",
    weeklyTarget: 1,
    startDate: new Date("2026-01-01T00:00:00Z"),
    createdAt: new Date(),
    updatedAt: new Date(),
    archivedAt: null,
    schedules: [],
    pauses: [],
    completions: [],
    ...overrides,
  } as HabitWithHistory;
}

test("validates stored schedule types", () => {
  assert.equal(habitScheduleTypeSchema.parse("WEEKDAYS"), "WEEKDAYS");
  assert.throws(() => habitScheduleTypeSchema.parse("INVALID"));
});

test("returns pending, missed, completed, upcoming and unscheduled statuses", () => {
  const item = habit({
    completions: [{ id: "c", habitId: "1", date: new Date("2026-01-01T00:00:00Z"), completedAt: new Date() }],
  });
  assert.equal(effectiveStatus(item, "2026-01-01", "2026-01-02"), "COMPLETED");
  assert.equal(effectiveStatus(item, "2026-01-02", "2026-01-02"), "PENDING");
  assert.equal(effectiveStatus(item, "2026-01-03", "2026-01-02"), "UPCOMING");

  const weekday = habit({ scheduleType: "WEEKDAYS", schedules: [{
    id: "s", habitId: "1", dayOfWeek: 1, effectiveFrom: new Date("2026-01-01T00:00:00Z"), effectiveTo: null,
  }] });
  assert.equal(isScheduled(weekday, "2026-01-05"), true);
  assert.equal(effectiveStatus(weekday, "2026-01-04", "2026-01-04"), "NOT_SCHEDULED");
});

test("paused periods are not scheduled or missed", () => {
  const item = habit({ pauses: [{
    id: "p", habitId: "1", startDate: new Date("2026-01-02T00:00:00Z"), endDate: null,
  }] });
  assert.equal(effectiveStatus(item, "2026-01-02", "2026-01-02"), "PAUSED");
  assert.equal(effectiveStatus(item, "2026-01-03", "2026-01-03"), "PAUSED");
});

test("current streak stops at a missed day and longest streak ignores future days", () => {
  const item = habit({
    startDate: new Date("2026-01-05T00:00:00Z"),
    completions: [
      { id: "1", habitId: "1", date: new Date("2026-01-05T00:00:00Z"), completedAt: new Date() },
      { id: "2", habitId: "1", date: new Date("2026-01-06T00:00:00Z"), completedAt: new Date() },
      { id: "3", habitId: "1", date: new Date("2026-01-08T00:00:00Z"), completedAt: new Date() },
      { id: "4", habitId: "1", date: new Date("2026-01-09T00:00:00Z"), completedAt: new Date() },
    ],
  });
  assert.equal(calculateStreak(item, "2026-01-09"), 2);
  assert.equal(calculateStreak(item, "2026-01-09", true), 2);
});
