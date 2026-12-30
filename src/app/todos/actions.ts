"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getTodoDelegate } from "@/lib/todo-db";
import { todoInputSchema, todoStatusSchema, type TodoInput } from "@/lib/todo";

function refreshTodos() {
  revalidatePath("/todos");
  revalidatePath("/settings");
  revalidatePath("/dashboard");
}

export async function createTodo(input: TodoInput) {
  const data = todoInputSchema.parse(input);
  await getTodoDelegate().create({
    data: { ...data, completedAt: data.status === "COMPLETED" ? new Date() : null },
  });
  refreshTodos();
}

export async function updateTodo(id: string, input: TodoInput) {
  const validId = z.string().min(1).parse(id);
  const data = todoInputSchema.parse(input);
  getTodoDelegate();
  await prisma.$transaction(async (tx) => {
    const existing = await tx.todo.findUniqueOrThrow({ where: { id: validId } });
    await tx.todo.update({
      where: { id: validId },
      data: {
        ...data,
        completedAt: data.status === "COMPLETED" ? (existing.completedAt ?? new Date()) : null,
      },
    });
  });
  refreshTodos();
}

export async function setTodoStatus(id: string, status: TodoInput["status"]) {
  const validId = z.string().min(1).parse(id);
  const validStatus = todoStatusSchema.parse(status);
  getTodoDelegate();
  await prisma.$transaction(async (tx) => {
    const existing = await tx.todo.findUniqueOrThrow({ where: { id: validId } });
    await tx.todo.update({
      where: { id: validId },
      data: {
        status: validStatus,
        completedAt: validStatus === "COMPLETED" ? (existing.completedAt ?? new Date()) : null,
      },
    });
  });
  refreshTodos();
}

export async function deleteTodo(id: string) {
  const validId = z.string().min(1).parse(id);
  await getTodoDelegate().delete({ where: { id: validId } });
  refreshTodos();
}
