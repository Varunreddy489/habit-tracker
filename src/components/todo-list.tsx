"use client";

import { useState, useTransition } from "react";
import type { Todo } from "@prisma/client";
import { ListTodo, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createTodo, deleteTodo, setTodoStatus } from "@/app/todos/actions";
import { TodoEditor } from "@/components/todo-editor";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { dateKey } from "@/lib/dates";
import { defaultTodoInput } from "@/lib/todo";
import {
  completedOn, formatTodoLabel, isOverdue, matchesTodoView, sortTodos,
  todayTodoSummary, todoGroupLabel, type TodoGroup, type TodoSort, type TodoView,
} from "@/lib/todo-logic";

const selectClass = "h-9 rounded-lg border bg-background px-2 text-sm";
const views: Array<{ value: TodoView; label: string }> = [
  { value: "INBOX", label: "Inbox" },
  { value: "TODAY", label: "Today" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "COMPLETED", label: "Completed" },
  { value: "ALL", label: "All tasks" },
];
const priorityColors: Record<Todo["priority"], string> = {
  URGENT: "text-red-600 dark:text-red-400",
  HIGH: "text-orange-600 dark:text-orange-400",
  MEDIUM: "text-blue-600 dark:text-blue-400",
  LOW: "text-muted-foreground",
};

function TodoRow({ todo, today, timezone, edit }: { todo: Todo; today: string; timezone: string; edit: (todo: Todo) => void }) {
  const [pending, startTransition] = useTransition();
  const completed = todo.status === "COMPLETED";
  const overdue = isOverdue(todo, today);

  function changeCompleted(checked: boolean) {
    startTransition(async () => {
      try {
        await setTodoStatus(todo.id, checked ? "COMPLETED" : "PENDING");
      } catch {
        toast.error("Could not update the task. Please try again.");
      }
    });
  }

  function remove() {
    if (!window.confirm(`Delete "${todo.title}"?`)) return;
    startTransition(async () => {
      try {
        await deleteTodo(todo.id);
        toast.success("Task deleted");
      } catch {
        toast.error("Could not delete the task. Please try again.");
      }
    });
  }

  return (
    <li className="flex items-start gap-3 border-t px-4 py-4 first:border-t-0">
      <Checkbox checked={completed} disabled={pending} onCheckedChange={changeCompleted}
        aria-label={`${completed ? "Mark incomplete" : "Mark complete"}: ${todo.title}`} className="mt-1 size-5" />
      <div className="min-w-0 flex-1">
        <p className={`break-words text-sm font-medium ${completed ? "text-muted-foreground line-through" : ""}`}>{todo.title}</p>
        {todo.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{todo.description}</p>}
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className={`font-medium ${priorityColors[todo.priority]}`}>{formatTodoLabel(todo.priority)} priority</span>
          <span>{formatTodoLabel(todo.category)}</span>
          <span>{formatTodoLabel(todo.status)}</span>
          {todo.dueDate && <span className={overdue ? "font-medium text-red-600 dark:text-red-400" : ""}>
            {overdue ? "Overdue · " : "Due "}{todo.dueDate}{todo.dueTime ? ` at ${todo.dueTime}` : ""}
          </span>}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Created {dateKey(todo.createdAt, timezone)}{todo.completedAt ? ` · Completed ${dateKey(todo.completedAt, timezone)}` : ""}
        </p>
      </div>
      <Button variant="ghost" size="icon" disabled={pending} onClick={() => edit(todo)} aria-label={`Edit ${todo.title}`}><Pencil className="size-4" /></Button>
      <Button variant="ghost" size="icon" disabled={pending} onClick={remove} aria-label={`Delete ${todo.title}`}><Trash2 className="size-4 text-muted-foreground" /></Button>
    </li>
  );
}

export function TodoList({ todos, today, timezone }: { todos: Todo[]; today: string; timezone: string }) {
  const [title, setTitle] = useState("");
  const [pending, startTransition] = useTransition();
  const [editor, setEditor] = useState<{ todo?: Todo } | null>(null);
  const [view, setView] = useState<TodoView>("INBOX");
  const [sort, setSort] = useState<TodoSort>("DUE_DATE");
  const [group, setGroup] = useState<TodoGroup>("DUE_DATE");
  const [priority, setPriority] = useState("ALL");
  const [category, setCategory] = useState("ALL");
  const activeCount = todos.filter((todo) => todo.status !== "COMPLETED").length;
  const completedCount = todos.length - activeCount;
  const summary = todayTodoSummary(todos, today);

  const visible = sortTodos(todos.filter((todo) =>
    matchesTodoView(todo, view, today, timezone) &&
    (priority === "ALL" || todo.priority === priority) &&
    (category === "ALL" || todo.category === category),
  ), sort);
  const sections = new Map<string, Todo[]>();
  for (const todo of visible) {
    const label = view === "TODAY"
      ? completedOn(todo, today, timezone) ? "Completed today" : isOverdue(todo, today) ? "Overdue" : "Today's tasks"
      : todoGroupLabel(todo, group);
    sections.set(label, [...(sections.get(label) ?? []), todo]);
  }
  const groups = view === "TODAY"
    ? ["Overdue", "Today's tasks", "Completed today"].filter((label) => sections.has(label))
    : [...sections.keys()];

  function addTodo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = title.trim();
    if (!value) return;
    startTransition(async () => {
      try {
        await createTodo({ ...defaultTodoInput, title: value });
        setTitle("");
      } catch {
        toast.error("Could not add the task. Please try again.");
      }
    });
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">{today} · {activeCount} pending · {completedCount} completed</p>
          <h1 className="text-2xl font-semibold">My Tasks</h1>
        </div>
        <Button onClick={() => setEditor({})}><Plus className="size-4" /> Add task</Button>
      </header>
      {editor && <TodoEditor todo={editor.todo} close={() => setEditor(null)} />}

      <Card className="p-4">
        <form onSubmit={addTodo} className="flex gap-2">
          <label htmlFor="todo-title" className="sr-only">New task</label>
          <Input id="todo-title" placeholder="Quick add a task..." value={title} onChange={(event) => setTitle(event.target.value)}
            maxLength={200} disabled={pending} autoComplete="off" />
          <Button type="submit" disabled={pending || !title.trim()}><Plus className="size-4" /> Add</Button>
        </form>
      </Card>

      <nav aria-label="Task views" className="flex gap-1 overflow-x-auto">
        {views.map((item) => <button key={item.value} type="button" onClick={() => setView(item.value)}
          aria-current={view === item.value ? "page" : undefined}
          className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${view === item.value ? "bg-secondary font-semibold text-foreground" : "text-muted-foreground hover:bg-muted"}`}>
          {item.label}
        </button>)}
      </nav>

      {view === "TODAY" && (
        <Card className="p-4">
          <h2 className="font-semibold">Today&apos;s due tasks</h2>
          <p className="mt-1 text-xs text-muted-foreground">Counts and percentage include only tasks due today. Overdue is shown separately.</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <span>Due: {summary.total}</span><span>Completed: {summary.completed}</span><span>Pending: {summary.pending}</span>
            <span>Overdue: {summary.overdue}</span><span>Completion: {summary.percentage === null ? "N/A" : `${summary.percentage}%`}</span>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <label className="grid gap-1 text-xs text-muted-foreground">Priority
          <select className={selectClass} value={priority} onChange={(event) => setPriority(event.target.value)}>
            <option value="ALL">All priorities</option>
            {["URGENT", "HIGH", "MEDIUM", "LOW"].map((item) => <option key={item} value={item}>{formatTodoLabel(item)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">Category
          <select className={selectClass} value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="ALL">All categories</option>
            {["PERSONAL", "WORK", "LEARNING", "HEALTH", "OTHER"].map((item) => <option key={item} value={item}>{formatTodoLabel(item)}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-xs text-muted-foreground">Sort by
          <select className={selectClass} value={sort} onChange={(event) => {
            const value = event.target.value;
            if (value === "DUE_DATE" || value === "PRIORITY" || value === "CREATED" || value === "UPDATED") setSort(value);
          }}>
            <option value="DUE_DATE">Due date</option><option value="PRIORITY">Priority</option>
            <option value="CREATED">Recently created</option><option value="UPDATED">Recently updated</option>
          </select>
        </label>
        {view !== "TODAY" && <label className="grid gap-1 text-xs text-muted-foreground">Group by
          <select className={selectClass} value={group} onChange={(event) => {
            const value = event.target.value;
            if (value === "DUE_DATE" || value === "PRIORITY" || value === "CATEGORY" || value === "STATUS") setGroup(value);
          }}>
            <option value="DUE_DATE">Due date</option><option value="PRIORITY">Priority</option>
            <option value="CATEGORY">Category</option><option value="STATUS">Status</option>
          </select>
        </label>}
      </div>

      {groups.length === 0 ? (
        <Card className="grid min-h-48 place-items-center p-6 text-center">
          <div><ListTodo className="mx-auto mb-3 size-8 text-muted-foreground" />
            <p className="font-medium">No tasks in this view</p>
            <p className="mt-1 text-sm text-muted-foreground">Add a task or change the filters.</p>
          </div>
        </Card>
      ) : <div className="space-y-5">{groups.map((label) => (
        <section key={label}>
          <h2 className="mb-2 text-sm font-semibold">{view === "TODAY" ? label : formatTodoLabel(label)} · {sections.get(label)?.length}</h2>
          <Card className="overflow-hidden py-0"><ul>{sections.get(label)?.map((todo) => (
            <TodoRow key={todo.id} todo={todo} today={today} timezone={timezone} edit={(item) => setEditor({ todo: item })} />
          ))}</ul></Card>
        </section>
      ))}</div>}
    </div>
  );
}
