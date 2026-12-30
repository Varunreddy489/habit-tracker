import type { Todo } from "@prisma/client";
import { dateKey } from "./dates";

export type TodoView = "INBOX" | "TODAY" | "UPCOMING" | "COMPLETED" | "ALL";
export type TodoSort = "DUE_DATE" | "PRIORITY" | "CREATED" | "UPDATED";
export type TodoGroup = "DUE_DATE" | "PRIORITY" | "CATEGORY" | "STATUS";

export function isOverdue(todo: Todo, today: string): boolean {
  return todo.status !== "COMPLETED" && todo.dueDate !== null && todo.dueDate < today;
}

export function completedOn(todo: Todo, day: string, timezone: string): boolean {
  return todo.status === "COMPLETED" && todo.completedAt !== null &&
    dateKey(todo.completedAt, timezone) === day;
}

export function matchesTodoView(todo: Todo, view: TodoView, today: string, timezone: string): boolean {
  switch (view) {
    case "INBOX": return todo.status !== "COMPLETED";
    case "TODAY": return (todo.status !== "COMPLETED" && todo.dueDate !== null && todo.dueDate <= today) ||
      completedOn(todo, today, timezone);
    case "UPCOMING": return todo.status !== "COMPLETED" && todo.dueDate !== null && todo.dueDate > today;
    case "COMPLETED": return todo.status === "COMPLETED";
    case "ALL": return true;
  }
}

export function todayTodoSummary(todos: Todo[], today: string) {
  const due = todos.filter((todo) => todo.dueDate === today);
  const completed = due.filter((todo) => todo.status === "COMPLETED").length;
  return {
    total: due.length,
    completed,
    pending: due.length - completed,
    overdue: todos.filter((todo) => isOverdue(todo, today)).length,
    percentage: due.length ? Math.round((completed / due.length) * 100) : null,
  };
}

const priorityOrder: Record<Todo["priority"], number> = {
  URGENT: 0,
  HIGH: 1,
  MEDIUM: 2,
  LOW: 3,
};

export function sortTodos(todos: Todo[], sort: TodoSort): Todo[] {
  return [...todos].sort((a, b) => {
    switch (sort) {
      case "DUE_DATE":
        return (a.dueDate ?? "9999-99-99").localeCompare(b.dueDate ?? "9999-99-99") ||
          (a.dueTime ?? "99:99").localeCompare(b.dueTime ?? "99:99") ||
          b.createdAt.getTime() - a.createdAt.getTime();
      case "PRIORITY": return priorityOrder[a.priority] - priorityOrder[b.priority] ||
        b.createdAt.getTime() - a.createdAt.getTime();
      case "CREATED": return b.createdAt.getTime() - a.createdAt.getTime();
      case "UPDATED": return b.updatedAt.getTime() - a.updatedAt.getTime();
    }
  });
}

export function todoGroupLabel(todo: Todo, group: TodoGroup): string {
  switch (group) {
    case "DUE_DATE": return todo.dueDate ?? "No due date";
    case "PRIORITY": return todo.priority;
    case "CATEGORY": return todo.category;
    case "STATUS": return todo.status;
  }
}

export function formatTodoLabel(value: string): string {
  return value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
}
