import type { Habit, HabitSchedule, PauseHistory, Completion } from "@prisma/client";
import { z } from "zod";
import { compareDate, parseDate, addDays, weekStart } from "./dates";

export const habitScheduleTypeSchema = z.enum(["DAILY", "WEEKDAYS", "WEEKLY"]);

export type HabitStatus =
  | "COMPLETED"
  | "PENDING"
  | "MISSED"
  | "UPCOMING"
  | "NOT_SCHEDULED"
  | "PAUSED";

export type HabitWithHistory = Habit & {
  schedules: HabitSchedule[];
  pauses: PauseHistory[];
  completions: Completion[];
};

export function isPaused(habit: HabitWithHistory, date: string): boolean {
  const target = parseDate(date).getTime();
  return habit.pauses.some((pause) => {
    const start = pause.startDate.getTime();
    const end = pause.endDate ? pause.endDate.getTime() : Number.POSITIVE_INFINITY;
    return target >= start && target <= end;
  });
}

export function isScheduled(habit: HabitWithHistory, date: string): boolean {
  const target = parseDate(date);
  if (target < habit.startDate) return false;
  if (habit.archivedAt && target >= habit.archivedAt) return false;
  if (isPaused(habit, date)) return false;

  if (habit.scheduleType === "DAILY") return true;
  if (habit.scheduleType === "WEEKLY") return true;

  const weekday = target.getUTCDay();
  return habit.schedules.some((schedule) => {
    if (schedule.dayOfWeek !== weekday) return false;
    if (target < schedule.effectiveFrom) return false;
    if (schedule.effectiveTo && target > schedule.effectiveTo) return false;
    return true;
  });
}

export function effectiveStatus(
  habit: HabitWithHistory,
  date: string,
  today: string,
): HabitStatus {
  if (isPaused(habit, date)) return "PAUSED";
  if (!isScheduled(habit, date)) return "NOT_SCHEDULED";

  const completed = habit.completions.some(
    (completion) => completion.date.toISOString().slice(0, 10) === date,
  );
  if (completed) return "COMPLETED";
  if (compareDate(date, today) > 0) return "UPCOMING";
  if (date === today) return "PENDING";
  return "MISSED";
}

export function calculateStreak(
  habit: HabitWithHistory,
  today: string,
  longest = false,
): number {
  if (habit.scheduleType === "WEEKLY") {
    const start = parseDate(habit.startDate.toISOString().slice(0, 10));
    let cursor = weekStart(habit.startDate.toISOString().slice(0, 10), 1);
    let current = 0;
    let longestStreak = 0;
    let foundStartedWeek = false;

    while (parseDate(cursor) <= parseDate(today)) {
      const weekEnd = addDays(cursor, 6);
      const elapsedEnd = compareDate(weekEnd, today) > 0 ? today : weekEnd;
      let completions = 0;
      for (let day = cursor; compareDate(day, elapsedEnd) <= 0; day = addDays(day, 1)) {
        if (habit.completions.some((completion) => completion.date.toISOString().slice(0, 10) === day)) {
          completions++;
        }
      }
      if (parseDate(cursor) >= start) {
        foundStartedWeek = true;
        if (completions >= habit.weeklyTarget) {
          current++;
          longestStreak = Math.max(longestStreak, current);
        } else if (compareDate(weekEnd, today) <= 0) {
          current = 0;
        }
      }
      cursor = addDays(cursor, 7);
    }
    return longest ? longestStreak : (foundStartedWeek ? current : 0);
  }

  let streak = 0;
  let longestStreak = 0;
  if (longest) {
    let cursor = parseDate(habit.startDate.toISOString().slice(0, 10));
    const end = parseDate(today);
    for (let i = 0; cursor <= end && i < 3650; i++) {
      const key = cursor.toISOString().slice(0, 10);
      if (isScheduled(habit, key)) {
        const status = effectiveStatus(habit, key, today);
        if (status === "COMPLETED") {
          streak++;
          longestStreak = Math.max(longestStreak, streak);
        } else if (status === "MISSED") {
          streak = 0;
        }
      }
      cursor = new Date(cursor.getTime() + 86_400_000);
    }
    return longestStreak;
  }

  let cursor = parseDate(today);
  const end = parseDate(habit.startDate.toISOString().slice(0, 10));

  for (let i = 0; cursor >= end && i < 3650; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (isScheduled(habit, key)) {
      const status = effectiveStatus(habit, key, today);
      if (status === "COMPLETED") {
        streak++;
        longestStreak = Math.max(longestStreak, streak);
        cursor = new Date(cursor.getTime() - 86_400_000);
        continue;
      }
      if (status === "PENDING" || status === "UPCOMING") {
        cursor = new Date(cursor.getTime() - 86_400_000);
        continue;
      }
      break;
    }
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return longest ? longestStreak : streak;
}
