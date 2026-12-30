import test from "node:test";
import assert from "node:assert/strict";
import type { Todo } from "@prisma/client";
import { todoAnalytics, todoDistribution, todoSeries } from "./todo-analytics";

function todo(overrides: Partial<Todo> = {}): Todo {
  return {
    id: "task",
    title: "Test",
    description: "",
    priority: "HIGH",
    status: "PENDING",
    category: "WORK",
    dueDate: null,
    dueTime: null,
    completedAt: null,
    createdAt: new Date("2026-03-01T00:00:00Z"),
    updatedAt: new Date("2026-03-01T00:00:00Z"),
    ...overrides,
  };
}

test("separates tasks created in the period from tasks completed in the period", () => {
  const older = todo({ status: "COMPLETED", completedAt: new Date("2026-03-10T10:00:00Z") });
  const recent = todo({ createdAt: new Date("2026-03-09T10:00:00Z"), dueDate: "2026-03-09" });
  const result = todoAnalytics([older, recent], "2026-03-10", "UTC", "7");
  assert.equal(result.total, 1);
  assert.equal(result.completed, 0);
  assert.equal(result.completedInPeriod, 1);
  assert.equal(result.overdue, 1);
  assert.equal(result.completionRate, 0);
});

test("daily, weekly and monthly due completion rates update after reopening", () => {
  const done = todo({ status: "COMPLETED", dueDate: "2026-03-09", completedAt: new Date("2026-03-10T10:00:00Z") });
  const pending = todo({ dueDate: "2026-03-09" });
  for (const granularity of ["day", "week", "month"] as const) {
    const points = todoSeries([done, pending], "2026-03-09", "2026-03-10", "UTC", 1, granularity);
    assert.equal(points.find((point) => point.due > 0)?.dueRate, 50);
    const reopened = { ...done, status: "PENDING" as const, completedAt: null };
    assert.equal(todoSeries([reopened, pending], "2026-03-09", "2026-03-10", "UTC", 1, granularity)
      .find((point) => point.due > 0)?.dueRate, 0);
  }
});

test("distributions count actual priority and category values", () => {
  const todos = [todo(), todo({ priority: "LOW", category: "PERSONAL" })];
  assert.equal(todoDistribution(todos, "priority").find((item) => item.name === "HIGH")?.count, 1);
  assert.equal(todoDistribution(todos, "category").find((item) => item.name === "WORK")?.count, 1);
});
