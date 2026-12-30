"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { parseDate, dateKey } from "@/lib/dates";
import { getTodoDelegate } from "@/lib/todo-db";
import { habitScheduleTypeSchema } from "@/lib/habits";
import {
  todoTitleSchema,
  todoInputSchema,
  todoPrioritySchema,
  todoStatusSchema,
  todoCategorySchema,
} from "@/lib/todo";

const habitSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().max(40).default("General"),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563eb"),
  icon: z.string().max(40).default("circle"),
  scheduleType: habitScheduleTypeSchema,
  weeklyTarget: z.coerce.number().int().min(1).max(7).default(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekdays: z.array(z.number().int().min(0).max(6)).default([]),
});

export async function createHabit(input: z.infer<typeof habitSchema>) {
  const data = habitSchema.parse(input);
  await prisma.$transaction(async (tx) => {
    const habit = await tx.habit.create({
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        color: data.color,
        icon: data.icon,
        scheduleType: data.scheduleType,
        weeklyTarget: data.scheduleType === "WEEKLY" ? data.weeklyTarget : 1,
        startDate: parseDate(data.startDate),
      },
    });
    if (data.scheduleType === "WEEKDAYS") {
      await tx.habitSchedule.createMany({
        data: data.weekdays.map((dayOfWeek) => ({
          habitId: habit.id,
          dayOfWeek,
          effectiveFrom: parseDate(data.startDate),
        })),
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function updateHabit(id: string, input: z.infer<typeof habitSchema>) {
  const data = habitSchema.parse(input);
  await prisma.$transaction(async (tx) => {
    await tx.habit.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        category: data.category,
        color: data.color,
        icon: data.icon,
        scheduleType: data.scheduleType,
        weeklyTarget: data.scheduleType === "WEEKLY" ? data.weeklyTarget : 1,
      },
    });
    await tx.habitSchedule.updateMany({
      where: { habitId: id, effectiveTo: null },
      data: { effectiveTo: parseDate(data.startDate) },
    });
    await tx.habitSchedule.deleteMany({
      where: { habitId: id, effectiveFrom: parseDate(data.startDate) },
    });
    if (data.scheduleType === "WEEKDAYS") {
      await tx.habitSchedule.createMany({
        data: data.weekdays.map((dayOfWeek) => ({
          habitId: id,
          dayOfWeek,
          effectiveFrom: parseDate(data.startDate),
        })),
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function toggleCompletion(habitId: string, date: string, timezone: string) {
  const today = dateKey(new Date(), timezone);
  if (date > today) throw new Error("Future habit completion is not allowed.");

  const dateValue = parseDate(date);
  await prisma.$transaction(async (tx) => {
    const habit = await tx.habit.findUnique({
      where: { id: habitId },
      include: { completions: true, schedules: true, pauses: true },
    });
    if (!habit) throw new Error("Habit not found.");
    if (habit.archivedAt && dateValue >= habit.archivedAt) {
      throw new Error("Archived habits cannot be changed.");
    }

    const existing = await tx.completion.findUnique({
      where: { habitId_date: { habitId, date: dateValue } },
    });
    if (existing) {
      await tx.completion.delete({ where: { id: existing.id } });
    } else {
      await tx.completion.create({
        data: { habitId, date: dateValue, completedAt: new Date() },
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/dashboard");
}

export async function archiveHabit(id: string) {
  await prisma.habit.update({
    where: { id },
    data: { archivedAt: new Date() },
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function pauseHabit(id: string, startDate: string) {
  await prisma.pauseHistory.create({
    data: { habitId: id, startDate: parseDate(startDate) },
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function resumeHabit(id: string, endDate: string) {
  const active = await prisma.pauseHistory.findFirst({
    where: { habitId: id, endDate: null },
  });
  if (active) {
    await prisma.pauseHistory.update({
      where: { id: active.id },
      data: { endDate: parseDate(endDate) },
    });
  }
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function deleteHabit(id: string) {
  await prisma.habit.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
}

export async function updateSettings(input: {
  timezone: string;
  theme: "light" | "dark" | "system";
  weekStartsOn: number;
}) {
  await prisma.settings.upsert({
    where: { id: "default" },
    create: { id: "default", ...input },
    update: input,
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/todos");
  revalidatePath("/trackers");
  revalidatePath("/trackers/[id]", "page");
}

export async function createExclusiveTracker(input: {
  name: string;
  startDate: string;
  color: string;
}) {
  const data = z.object({
    name: z.string().trim().min(1).max(80),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }).parse(input);

  await prisma.exclusiveTracker.create({
    data: {
      name: data.name,
      startDate: parseDate(data.startDate),
      color: data.color,
    },
  });
  revalidatePath("/trackers");
}

export async function updateExclusiveTracker(
  id: string,
  input: { name: string; startDate: string; color: string },
) {
  const data = z.object({
    name: z.string().trim().min(1).max(80),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  }).parse(input);

  await prisma.exclusiveTracker.update({
    where: { id },
    data: {
      name: data.name,
      startDate: parseDate(data.startDate),
      color: data.color,
    },
  });
  revalidatePath("/trackers");
  revalidatePath(`/trackers/${id}`);
}

export async function toggleExclusiveTrackerEntry(
  trackerId: string,
  date: string,
  timezone: string,
) {
  const today = dateKey(new Date(), timezone);
  if (date > today) throw new Error("Future tracker entries are not allowed.");

  await prisma.$transaction(async (tx) => {
    const tracker = await tx.exclusiveTracker.findUnique({ where: { id: trackerId } });
    if (!tracker) throw new Error("Tracker not found.");

    const dateValue = parseDate(date);
    if (dateValue < tracker.startDate) throw new Error("The date is before this tracker started.");

    const existing = await tx.exclusiveTrackerEntry.findUnique({
      where: { trackerId_date: { trackerId, date: dateValue } },
    });
    if (existing) {
      await tx.exclusiveTrackerEntry.delete({ where: { id: existing.id } });
    } else {
      await tx.exclusiveTrackerEntry.create({
        data: { trackerId, date: dateValue, completed: true },
      });
    }
  });
  revalidatePath("/trackers");
  revalidatePath(`/trackers/${trackerId}`);
  revalidatePath("/dashboard");
}

export async function deleteExclusiveTracker(id: string) {
  await prisma.exclusiveTracker.delete({ where: { id } });
  revalidatePath("/trackers");
  revalidatePath(`/trackers/${id}`);
  revalidatePath("/dashboard");
}

export async function replaceImportedData(input: unknown) {
  const schema = z.object({
    settings: z.object({
      timezone: z.string(),
      theme: z.enum(["light", "dark", "system"]),
      weekStartsOn: z.number().int().min(0).max(6),
    }).optional(),
    habits: z.array(z.object({
      name: z.string().min(1),
      description: z.string().default(""),
      category: z.string().default("General"),
      color: z.string().default("#2563eb"),
      icon: z.string().default("circle"),
      scheduleType: z.enum(["DAILY", "WEEKDAYS", "WEEKLY"]),
      weeklyTarget: z.number().int().min(1).max(7).default(1),
      startDate: z.string(),
      archivedAt: z.string().nullable().optional(),
      schedules: z.array(z.object({
        dayOfWeek: z.number().int().min(0).max(6).nullable(),
        effectiveFrom: z.string(),
        effectiveTo: z.string().nullable().optional(),
      })).default([]),
      completions: z.array(z.object({ date: z.string() })).default([]),
    })),
    todos: z.array(z.object({
      title: todoTitleSchema,
      description: z.string().optional(),
      priority: todoPrioritySchema.optional(),
      status: todoStatusSchema.optional(),
      category: todoCategorySchema.optional(),
      dueDate: z.iso.date().nullable().optional(),
      dueTime: z.string().nullable().optional(),
      createdAt: z.iso.datetime(),
      updatedAt: z.iso.datetime().optional(),
      completedAt: z.iso.datetime().nullable(),
    })).optional(),
  });
  const data = schema.parse(input);
  const todos = data.todos?.map((todo) => {
    const values = todoInputSchema.parse({
      title: todo.title,
      description: todo.description ?? "",
      priority: todo.priority ?? "MEDIUM",
      status: todo.status ?? (todo.completedAt ? "COMPLETED" : "PENDING"),
      category: todo.category ?? "PERSONAL",
      dueDate: todo.dueDate ?? null,
      dueTime: todo.dueTime ?? null,
    });
    if ((values.status === "COMPLETED") !== (todo.completedAt !== null)) {
      throw new Error("Task status and completion timestamp do not match.");
    }
    return {
      ...values,
      createdAt: new Date(todo.createdAt),
      updatedAt: new Date(todo.updatedAt ?? todo.createdAt),
      completedAt: todo.completedAt ? new Date(todo.completedAt) : null,
    };
  });
  if (data.todos !== undefined) getTodoDelegate();

  await prisma.$transaction(async (tx) => {
    await tx.completion.deleteMany();
    await tx.habitSchedule.deleteMany();
    await tx.pauseHistory.deleteMany();
    await tx.habit.deleteMany();

    if (data.settings) {
      await tx.settings.upsert({
        where: { id: "default" },
        create: { id: "default", ...data.settings },
        update: data.settings,
      });
    }

    if (todos !== undefined) {
      await tx.todo.deleteMany();
      await tx.todo.createMany({ data: todos });
    }

    for (const habitData of data.habits) {
      const habit = await tx.habit.create({
        data: {
          name: habitData.name,
          description: habitData.description,
          category: habitData.category,
          color: habitData.color,
          icon: habitData.icon,
          scheduleType: habitData.scheduleType,
          weeklyTarget: habitData.weeklyTarget,
          startDate: parseDate(habitData.startDate),
          archivedAt: habitData.archivedAt ? parseDate(habitData.archivedAt) : null,
        },
      });
      await tx.habitSchedule.createMany({
        data: habitData.schedules.map((schedule) => ({
          habitId: habit.id,
          dayOfWeek: schedule.dayOfWeek,
          effectiveFrom: parseDate(schedule.effectiveFrom),
          effectiveTo: schedule.effectiveTo ? parseDate(schedule.effectiveTo) : null,
        })),
      });
      await tx.completion.createMany({
        data: habitData.completions.map((completion) => ({
          habitId: habit.id,
          date: parseDate(completion.date),
        })),
      });
    }
  });
  revalidatePath("/");
  revalidatePath("/tracker");
  revalidatePath("/habits");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
  revalidatePath("/todos");
}
