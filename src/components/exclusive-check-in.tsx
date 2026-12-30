"use client";

import { useTransition } from "react";
import { Check, Minus } from "lucide-react";
import { toast } from "sonner";
import { toggleExclusiveTrackerEntry } from "@/app/actions";
import { parseDate } from "@/lib/dates";

export function ExclusiveCheckIn({
  trackerId,
  trackerName,
  day,
  start,
  today,
  timezone,
  hit,
  showWeekday = false,
}: {
  trackerId: string;
  trackerName: string;
  day: string;
  start: string;
  today: string;
  timezone: string;
  hit: boolean;
  showWeekday?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const beforeStart = day < start;
  const future = day > today;
  const status = beforeStart ? "Before start" : future ? "Upcoming" : hit ? "Done" : "Not done";
  const date = parseDate(day);
  const fullDate = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);

  function toggle() {
    startTransition(async () => {
      try {
        await toggleExclusiveTrackerEntry(trackerId, day, timezone);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not save entry");
      }
    });
  }

  return (
    <button
      type="button"
      disabled={beforeStart || future || pending}
      onClick={toggle}
      aria-pressed={hit && !beforeStart && !future}
      aria-label={`${trackerName}, ${fullDate}${day === today ? ", today" : ""}, ${status}`}
      title={`${fullDate}: ${status}`}
      className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border p-1 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
        hit && !beforeStart && !future
          ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          : beforeStart || future
            ? "border-zinc-100 text-zinc-400 dark:border-zinc-800 dark:text-zinc-500"
            : "border-zinc-200 text-zinc-600 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
      }`}
    >
      {showWeekday && <span className="text-[10px]">{weekday}</span>}
      <span className={`text-sm font-semibold ${day === today ? "underline underline-offset-4" : ""}`}>
        {date.getUTCDate()}
      </span>
      <span className="flex items-center justify-center gap-1 text-[10px]">
        {hit && !beforeStart && !future ? <Check className="size-3.5" aria-hidden="true" /> : <Minus className="size-3.5" aria-hidden="true" />}
        <span className="hidden sm:inline">{status}</span>
      </span>
    </button>
  );
}
