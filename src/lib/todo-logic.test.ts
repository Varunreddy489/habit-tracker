import test from "node:test";
import assert from "node:assert/strict";
import type { Todo } from "@prisma/client";
import { completedOn, isOverdue, matchesTodoView, todayTodoSummary } from "./todo-logic";
import { defaultTodoInput, todoInputSchema } from "./todo";

function todo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "task",
    title: "Test",
    description: "",
    priority: "MEDIUM",
    status: "PENDING",
    category: "PERSONAL",
    dueDate: null,
    dueTime: null,
    completedAt: null,
    createdAt: new Date("2026-03-01T00:00:00Z"),
    updatedAt: new Date("2026-03-01T00:00:00Z"),
    ...overrides,
  };
}

test("validates optional due dates, times and calendar dates", () => {
  assert.equal(todoInputSchema.safeParse({ ...defaultTodoInput, title: "Read" }).success, true);
  assert.equal(todoInputSchema.safeParse({ ...defaultTodoInput, title: "Read", dueTime: "08:00" }).success, false);
  assert.equal(todoInputSchema.safeParse({ ...defaultTodoInput, title: "Read", dueDate: "2026-02-29" }).success, false);
  assert.equal(todoInputSchema.safeParse({ ...defaultTodoInput, title: "Read", dueDate: "2024-02-29", dueTime: "23:59" }).success, true);
});

test("today and upcoming views distinguish undated, overdue and future tasks", () => {
  const today = "2026-03-10";
  const overdue = todo({ dueDate: "2026-03-09" });
  const future = todo({ dueDate: "2026-03-11" });
  const undated = todo();
  assert.equal(isOverdue(overdue, today), true);
  assert.equal(matchesTodoView(overdue, "TODAY", today, "UTC"), true);
  assert.equal(matchesTodoView(future, "UPCOMING", today, "UTC"), true);
  assert.equal(matchesTodoView(undated, "TODAY", today, "UTC"), false);
  assert.equal(todayTodoSummary([overdue, future, undated], today).percentage, null);
});

test("today summary counts only due tasks and recognizes completion in the configured timezone", () => {
  const completed = todo({
    status: "COMPLETED",
    dueDate: "2026-03-10",
    completedAt: new Date("2026-03-10T01:00:00Z"),
  });
  const pending = todo({ dueDate: "2026-03-10" });
  assert.deepEqual(todayTodoSummary([completed, pending, todo()], "2026-03-10"), {
    total: 2, completed: 1, pending: 1, overdue: 0, percentage: 50,
  });
  assert.equal(completedOn(completed, "2026-03-09", "America/Los_Angeles"), true);
  assert.equal(completedOn(completed, "2026-03-10", "Asia/Kolkata"), true);
});
