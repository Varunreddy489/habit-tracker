import { AppShell } from "@/components/app-shell";
import { HabitDialog } from "@/components/habit-dialog";
import { HabitManager } from "@/components/habit-manager";
import { prisma } from "@/lib/prisma";
import { habitScheduleTypeSchema } from "@/lib/habits";

export const instant = false;

export default async function HabitsPage() {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  const habits = await prisma.habit.findMany({
    include: { schedules: true, pauses: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <div className="mx-auto max-w-5xl p-4 md:p-6">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-500">Personal routines</p>
            <h1 className="text-2xl font-semibold">My Habits</h1>
          </div>
          <HabitDialog />
        </header>
        {habits.length ? (
          <HabitManager habits={habits.map((habit) => ({
            ...habit,
            scheduleType: habitScheduleTypeSchema.parse(habit.scheduleType),
          }))} />
        ) : (
          <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed text-center">
            <div>
              <p className="font-medium">No habits yet</p>
              <p className="mt-1 text-sm text-zinc-500">Create your first habit to start tracking.</p>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
