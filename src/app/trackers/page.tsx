import { AppShell } from "@/components/app-shell";
import { ExclusiveTrackerManager } from "@/components/exclusive-tracker";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/lib/dates";

export const instant = false;

export default async function ExclusiveTrackersPage() {
  const settings = await prisma.settings.findUnique({ where: { id: "default" } });
  const trackers = await prisma.exclusiveTracker.findMany({
    include: { entries: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <ExclusiveTrackerManager
        trackers={trackers}
        timezone={settings?.timezone ?? "UTC"}
        weekStartsOn={settings?.weekStartsOn ?? 1}
        today={dateKey(new Date(), settings?.timezone ?? "UTC")}
      />
    </AppShell>
  );
}
