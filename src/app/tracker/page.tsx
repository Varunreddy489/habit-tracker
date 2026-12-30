import { AppShell } from "@/components/app-shell";
import { Tracker } from "@/components/tracker";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/dates";

export const instant = false;

export default async function TrackerPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const params = await searchParams;
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  const timezone = settings?.timezone ?? "UTC";
  const today = dateKey(new Date(), timezone);
  const selectedDate = /^\d{4}-\d{2}-\d{2}$/.test(params.date ?? "") && (params.date ?? "") <= today
    ? params.date!
    : today;
  const habits = await prisma.habit.findMany({
    include: { schedules: true, pauses: true, completions: true },
    orderBy: { createdAt: "asc" },
  });

  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <Tracker
        habits={habits}
        selectedDate={selectedDate}
        timezone={timezone}
        weekStartsOn={settings?.weekStartsOn ?? 1}
      />
    </AppShell>
  );
}
