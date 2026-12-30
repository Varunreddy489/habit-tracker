import type { Todo } from "@prisma/client";
import { addDays, dateKey, weekStart } from "./dates";
import { isOverdue } from "./todo-logic";

export type TodoPeriod = "7" | "30" | "90" | "all";
export type TodoSeriesPoint = {
  date: string;
  created: number;
  completed: number;
  due: number;
  dueCompleted: number;
  dueRate: number | null;
};

export function todoDistribution(todos: Todo[], field: "priority" | "category") {
  const options = field === "priority"
    ? ["URGENT", "HIGH", "MEDIUM", "LOW"]
    : ["PERSONAL", "WORK", "LEARNING", "HEALTH", "OTHER"];
  return options.map((name) => ({
    name,
    count: todos.filter((todo) => todo[field] === name).length,
  }));
}

export function todoPeriodStart(todos: Todo[], period: TodoPeriod, today: string, timezone: string): string {
  if (period !== "all") return addDays(today, -(Number(period) - 1));
  return todos.reduce((earliest, todo) => {
    const created = dateKey(todo.createdAt, timezone);
    return created < earliest ? created : earliest;
  }, today);
}

export function todoAnalytics(todos: Todo[], today: string, timezone: string, period: TodoPeriod) {
  const start = todoPeriodStart(todos, period, today, timezone);
  const created = todos.filter((todo) => {
    const day = dateKey(todo.createdAt, timezone);
    return day >= start && day <= today;
  });
  const completed = created.filter((todo) => todo.status === "COMPLETED").length;
  return {
    start,
    cohort: created,
    total: created.length,
    completed,
    pending: created.length - completed,
    overdue: created.filter((todo) => isOverdue(todo, today)).length,
    completionRate: created.length ? Math.round((completed / created.length) * 100) : null,
    completedInPeriod: todos.filter((todo) => {
      if (!todo.completedAt) return false;
      const day = dateKey(todo.completedAt, timezone);
      return day >= start && day <= today;
    }).length,
  };
}

export function todoSeries(
  todos: Todo[],
  start: string,
  today: string,
  timezone: string,
  weekStartsOn: number,
  granularity: "day" | "week" | "month",
): TodoSeriesPoint[] {
  const bucket = (day: string) => granularity === "week"
    ? weekStart(day, weekStartsOn)
    : granularity === "month" ? day.slice(0, 7) : day;
  const points = new Map<string, TodoSeriesPoint>();
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const key = bucket(day);
    if (!points.has(key)) points.set(key, { date: key, created: 0, completed: 0, due: 0, dueCompleted: 0, dueRate: null });
  }
  for (const todo of todos) {
    const createdDay = dateKey(todo.createdAt, timezone);
    if (createdDay >= start && createdDay <= today) {
      const point = points.get(bucket(createdDay));
      if (point) point.created++;
    }
    if (todo.completedAt) {
      const completedDay = dateKey(todo.completedAt, timezone);
      if (completedDay >= start && completedDay <= today) {
        const point = points.get(bucket(completedDay));
        if (point) point.completed++;
      }
    }
    if (todo.dueDate && todo.dueDate >= start && todo.dueDate <= today) {
      const point = points.get(bucket(todo.dueDate));
      if (point) {
        point.due++;
        if (todo.status === "COMPLETED") point.dueCompleted++;
      }
    }
  }
  return [...points.values()].map((point) => ({
    ...point,
    dueRate: point.due ? Math.round(point.dueCompleted / point.due * 100) : null,
  }));
}
