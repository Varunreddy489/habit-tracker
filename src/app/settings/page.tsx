import { AppShell } from "@/components/app-shell";
import { SettingsPanel } from "@/components/settings";
import { prisma } from "@/lib/prisma";
import { getTodoDelegate } from "@/lib/todo-db";

export const instant = false;

export default async function SettingsPage() {
  const settings = await prisma.settings.upsert({
    where: { id: "default" },
    create: { id: "default" },
    update: {},
  });
  const habits = await prisma.habit.findMany({
    include: { schedules: true, pauses: true, completions: true },
  });
  const todos = await getTodoDelegate().findMany({ orderBy: { createdAt: "desc" } });
  const exportData = {
    settings: {
      timezone: settings.timezone,
      theme: settings.theme as "light" | "dark" | "system",
      weekStartsOn: settings.weekStartsOn,
    },
    habits: habits.map((habit) => ({
      name: habit.name,
      description: habit.description,
      category: habit.category,
      color: habit.color,
      icon: habit.icon,
      scheduleType: habit.scheduleType,
      weeklyTarget: habit.weeklyTarget,
      startDate: habit.startDate.toISOString().slice(0, 10),
      archivedAt: habit.archivedAt?.toISOString().slice(0, 10) ?? null,
      schedules: habit.schedules.map((schedule) => ({
        dayOfWeek: schedule.dayOfWeek,
        effectiveFrom: schedule.effectiveFrom.toISOString().slice(0, 10),
        effectiveTo: schedule.effectiveTo?.toISOString().slice(0, 10) ?? null,
      })),
      completions: habit.completions.map((completion) => ({
        date: completion.date.toISOString().slice(0, 10),
        completedAt: completion.completedAt.toISOString(),
      })),
    })),
    todos: todos.map((todo) => ({
      title: todo.title,
      description: todo.description,
      priority: todo.priority,
      status: todo.status,
      category: todo.category,
      dueDate: todo.dueDate,
      dueTime: todo.dueTime,
      createdAt: todo.createdAt.toISOString(),
      updatedAt: todo.updatedAt.toISOString(),
      completedAt: todo.completedAt?.toISOString() ?? null,
    })),
  };
  return (
    <AppShell theme={exportData.settings.theme}>
      <SettingsPanel
        initial={exportData.settings}
        exportData={exportData}
      />
    </AppShell>
  );
}
