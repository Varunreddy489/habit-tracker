"use client";

import { useState, useTransition } from "react";
import type { Todo } from "@prisma/client";
import { toast } from "sonner";
import { createTodo, updateTodo } from "@/app/todos/actions";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { defaultTodoInput, todoInputSchema, type TodoInput } from "@/lib/todo";
import { formatTodoLabel } from "@/lib/todo-logic";

const selectClass = "h-9 w-full rounded-lg border bg-background px-2 text-sm";

export function TodoEditor({ todo, close }: { todo?: Todo; close: () => void }) {
  const [value, setValue] = useState<TodoInput>(todo ? {
    title: todo.title,
    description: todo.description,
    priority: todo.priority,
    status: todo.status,
    category: todo.category,
    dueDate: todo.dueDate,
    dueTime: todo.dueTime,
  } : defaultTodoInput);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = todoInputSchema.safeParse(value);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the task details.");
      return;
    }
    startTransition(async () => {
      try {
        if (todo) await updateTodo(todo.id, parsed.data);
        else await createTodo(parsed.data);
        toast.success(todo ? "Task updated" : "Task added");
        close();
      } catch {
        toast.error("Could not save the task. Please try again.");
      }
    });
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !pending) close(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{todo ? "Edit task" : "Add task"}</DialogTitle>
          <DialogDescription>Choose details for this task. Only the title is required.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label className="grid gap-1 text-sm font-medium">
            Title
            <Input required maxLength={200} value={value.title} onChange={(event) => setValue({ ...value, title: event.target.value })} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Description <span className="font-normal text-muted-foreground">(optional)</span>
            <textarea
              value={value.description}
              onChange={(event) => setValue({ ...value, description: event.target.value })}
              maxLength={2000}
              rows={3}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-sm font-medium">
              Priority
              <select className={selectClass} value={value.priority} onChange={(event) => {
                const result = todoInputSchema.shape.priority.safeParse(event.target.value);
                if (result.success) setValue({ ...value, priority: result.data });
              }}>
                {["LOW", "MEDIUM", "HIGH", "URGENT"].map((item) => <option key={item} value={item}>{formatTodoLabel(item)}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Category
              <select className={selectClass} value={value.category} onChange={(event) => {
                const result = todoInputSchema.shape.category.safeParse(event.target.value);
                if (result.success) setValue({ ...value, category: result.data });
              }}>
                {["PERSONAL", "WORK", "LEARNING", "HEALTH", "OTHER"].map((item) => <option key={item} value={item}>{formatTodoLabel(item)}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Status
              <select className={selectClass} value={value.status} onChange={(event) => {
                const result = todoInputSchema.shape.status.safeParse(event.target.value);
                if (result.success) setValue({ ...value, status: result.data });
              }}>
                {["PENDING", "IN_PROGRESS", "COMPLETED"].map((item) => <option key={item} value={item}>{formatTodoLabel(item)}</option>)}
              </select>
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1 text-sm font-medium">
              <label htmlFor="todo-due-date">Due date <span className="font-normal text-muted-foreground">(optional)</span></label>
              <DatePicker id="todo-due-date" label="Due date" clearable value={value.dueDate ?? ""} onChange={(dueDate) => setValue({ ...value, dueDate: dueDate || null, dueTime: dueDate ? value.dueTime : null })} />
            </div>
            <label className="grid gap-1 text-sm font-medium">
              Due time <span className="font-normal text-muted-foreground">(optional)</span>
              <Input type="time" value={value.dueTime ?? ""} disabled={!value.dueDate} onChange={(event) => setValue({ ...value, dueTime: event.target.value || null })} />
            </label>
          </div>
          <Button type="submit" disabled={pending}>{pending ? "Saving..." : todo ? "Save changes" : "Add task"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
