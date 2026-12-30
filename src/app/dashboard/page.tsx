import { AppShell } from "@/components/app-shell";
import { Dashboard } from "@/components/dashboard";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/dates";
import { getTodoDelegate } from "@/lib/todo-db";

export const instant = false;

export default async function DashboardPage() {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  const timezone = settings?.timezone ?? "UTC";
  const habits = await prisma.habit.findMany({
    include: { schedules: true, pauses: true, completions: true },
  });
  const todos = await getTodoDelegate().findMany({ orderBy: { createdAt: "desc" } });
  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <Dashboard habits={habits} todos={todos} today={dateKey(new Date(), timezone)} timezone={timezone} weekStartsOn={settings?.weekStartsOn ?? 1} />
    </AppShell>
  );
}
