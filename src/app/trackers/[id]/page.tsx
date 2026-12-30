import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ExclusiveCheckIn } from "@/components/exclusive-check-in";
import { Card } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { addDays, dateKey, parseDate } from "@/lib/dates";
import { getMonthCalendar } from "@/lib/exclusive-calendar";

export const instant = false;

export default async function ExclusiveTrackerCalendarPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ month?: string }>;
}) {
  const { id } = await params;
  const { month: requestedMonth } = await searchParams;
  const [settings, tracker] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "default" } }),
    prisma.exclusiveTracker.findUnique({
      where: { id },
      include: { entries: true },
    }),
  ]);
  if (!tracker) notFound();

  const timezone = settings?.timezone ?? "UTC";
  const today = dateKey(new Date(), timezone);
  const start = tracker.startDate.toISOString().slice(0, 10);
  const firstMonth = start.slice(0, 7);
  const currentMonth = today.slice(0, 7);
  const validMonth =
    requestedMonth &&
    /^(?:[1-9]\d{3})-(?:0[1-9]|1[0-2])$/.test(requestedMonth) &&
    requestedMonth >= firstMonth &&
    requestedMonth <= currentMonth;
  const month = validMonth ? requestedMonth : currentMonth;
  const firstDay = `${month}-01`;
  const monthDate = parseDate(firstDay);
  const weekStartsOn = settings?.weekStartsOn ?? 1;
  const { previousMonth, nextMonth, days } = getMonthCalendar(month, weekStartsOn);
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" })
      .format(parseDate(addDays("2023-01-01", (weekStartsOn + index) % 7))),
  );
  const completedDates = new Set(tracker.entries.map((entry) => entry.date.toISOString().slice(0, 10)));
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate);
  const calendarUrl = `/trackers/${tracker.id}`;
  const linkStyle = "inline-flex size-9 items-center justify-center rounded-lg border hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500";

  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <div className="mx-auto max-w-4xl p-4 md:p-6">
        <Link href="/trackers" className="mb-5 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to exclusive trackers
        </Link>
        <header className="mb-6">
          <p className="text-sm text-muted-foreground">Check-in history</p>
          <h1 className="text-2xl font-semibold">{tracker.name}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Started {start} · Select a past or current day to change its check-in.</p>
        </header>

        <Card className="p-4 sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{monthLabel}</h2>
            <div className="flex items-center gap-2">
              {previousMonth >= firstMonth ? (
                <Link href={`${calendarUrl}?month=${previousMonth}`} className={linkStyle} aria-label="Previous month">
                  <ChevronLeft className="size-4" />
                </Link>
              ) : (
                <span className={`${linkStyle} opacity-40`} aria-hidden="true"><ChevronLeft className="size-4" /></span>
              )}
              {nextMonth <= currentMonth ? (
                <Link href={`${calendarUrl}?month=${nextMonth}`} className={linkStyle} aria-label="Next month">
                  <ChevronRight className="size-4" />
                </Link>
              ) : (
                <span className={`${linkStyle} opacity-40`} aria-hidden="true"><ChevronRight className="size-4" /></span>
              )}
            </div>
          </div>

          <form action={calendarUrl} className="mb-5 flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-xs font-medium">
              Go to month
              <input
                type="month"
                name="month"
                defaultValue={month}
                min={firstMonth <= currentMonth ? firstMonth : currentMonth}
                max={currentMonth}
                className="h-9 rounded-lg border bg-background px-2 text-sm"
              />
            </label>
            <button type="submit" className="h-9 rounded-lg border px-3 text-sm font-medium hover:bg-muted">Go</button>
          </form>

          <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>✓ Done</span>
            <span>− Not done</span>
            <span>Dimmed: before start or upcoming</span>
            <span>Underlined: today</span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-2" aria-label={`${tracker.name} calendar for ${monthLabel}`}>
            {weekdays.map((weekday) => (
              <div key={weekday} className="pb-1 text-center text-xs font-medium text-muted-foreground">
                <span className="hidden sm:inline">{weekday}</span>
                <span className="sm:hidden" aria-hidden="true">{weekday.slice(0, 1)}</span>
              </div>
            ))}
            {days.map((day, index) =>
              day === null ? (
                <div key={`empty-${index}`} aria-hidden="true" />
              ) : (
                <ExclusiveCheckIn
                  key={day}
                  trackerId={tracker.id}
                  trackerName={tracker.name}
                  day={day}
                  start={start}
                  today={today}
                  timezone={timezone}
                  hit={completedDates.has(day)}
                />
              ),
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
