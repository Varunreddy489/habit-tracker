"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/date-picker";
import { toast } from "sonner";
import { toggleCompletion } from "@/app/actions";
import { addDays, dateKey, weekStart } from "@/lib/dates";
import { effectiveStatus, type HabitWithHistory } from "@/lib/habits";

type Props = {
  habits: HabitWithHistory[];
  selectedDate: string;
  timezone: string;
  weekStartsOn: number;
};

export function Tracker({ habits, selectedDate, timezone, weekStartsOn }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const today = dateKey(new Date(), timezone);
  const weekStartDate = weekStart(selectedDate, weekStartsOn);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i));

  const statusByHabit = useMemo(
    () =>
      habits.map((habit) => ({
        habit,
        status: effectiveStatus(habit, selectedDate, today),
      })),
    [habits, selectedDate, today],
  );
  const scheduled = statusByHabit.filter(({ habit }) =>
    ["COMPLETED", "PENDING", "MISSED", "UPCOMING", "PAUSED"].includes(
      effectiveStatus(habit, selectedDate, today),
    ),
  );
  const completed = scheduled.filter(({ status }) => status === "COMPLETED").length;
  const percentage = scheduled.length ? Math.round((completed / scheduled.length) * 100) : 0;

  function navigate(date: string) {
    router.push(`/tracker?date=${date}`);
  }

  function handleToggle(habit: HabitWithHistory) {
    if (selectedDate > today) {
      toast.error("You can't complete habits for a future date.");
      return;
    }
    startTransition(async () => {
      await toggleCompletion(habit.id, selectedDate, timezone);
      toast.success("Progress saved");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-[1600px] p-4 md:p-6">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-zinc-500">Daily Habit Tracker</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {new Intl.DateTimeFormat("en-US", {
              timeZone: timezone,
              weekday: "long",
              month: "long",
              day: "numeric",
            }).format(new Date(`${selectedDate}T12:00:00Z`))}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => navigate(addDays(selectedDate, -1))}>
            <ChevronLeft />
          </Button>
          <DatePicker label="Tracker date" value={selectedDate} max={today} onChange={navigate} weekStartsOn={weekStartsOn === 1 ? 1 : 0} />
          <Button
            variant="outline"
            size="icon"
            aria-label="Next day"
            disabled={selectedDate >= today}
            onClick={() => navigate(addDays(selectedDate, 1))}
          >
            <ChevronRight />
          </Button>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
        <Card className="p-5">
          <div className="mb-5">
            <div className="mb-2 flex items-end justify-between">
              <div>
                <p className="text-sm text-zinc-500">Daily progress</p>
                <p className="text-2xl font-semibold">{completed}/{scheduled.length}</p>
              </div>
              <span className="text-sm font-semibold text-blue-600">{percentage}%</span>
            </div>
            <Progress value={percentage} className="h-2" />
          </div>

          {scheduled.length === 0 ? (
            <div className="grid min-h-72 place-items-center rounded-xl border border-dashed text-center">
              <div>
                <CheckCircle2 className="mx-auto mb-3 size-8 text-zinc-300" />
                <p className="font-medium">No habits scheduled</p>
                <p className="mt-1 text-sm text-zinc-500">Enjoy the open day or add a new habit.</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {statusByHabit
                .filter(({ status }) => status !== "NOT_SCHEDULED")
                .map(({ habit, status }) => (
                  <div
                    key={habit.id}
                    className="flex items-center gap-3 rounded-xl border border-zinc-200/70 p-3 transition hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900"
                  >
                    <Checkbox
                      checked={status === "COMPLETED"}
                      disabled={selectedDate > today || isPending || status === "PAUSED"}
                      onCheckedChange={() => handleToggle(habit)}
                      aria-label={`Mark ${habit.name} ${status === "COMPLETED" ? "incomplete" : "complete"}`}
                    />
                    <div className="size-9 rounded-lg" style={{ backgroundColor: `${habit.color}18`, border: `1px solid ${habit.color}35` }} />
                    <div className="min-w-0 flex-1">
                      <p className={`font-medium ${status === "COMPLETED" ? "text-zinc-500 line-through" : ""}`}>{habit.name}</p>
                      {habit.description && <p className="truncate text-sm text-zinc-500">{habit.description}</p>}
                    </div>
                    <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {status}
                    </span>
                  </div>
                ))}
            </div>
          )}
          {scheduled.length > 0 && completed === scheduled.length && (
            <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              Great job! You've completed all your habits for today.
            </div>
          )}
        </Card>

        <Card className="overflow-hidden p-5">
          <div className="mb-4">
            <p className="text-sm text-zinc-500">Weekly progress</p>
            <p className="font-semibold">{weekDays[0]} - {weekDays[6]}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-sm">
              <thead>
                <tr className="text-zinc-500">
                  <th className="pb-3 text-left font-medium">Habit</th>
                  {weekDays.map((day) => (
                    <th key={day} className={`pb-3 text-center font-medium ${day === selectedDate ? "text-blue-600" : ""}`}>
                      {new Intl.DateTimeFormat("en-US", { weekday: "narrow", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`))}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {habits.filter((habit) => effectiveStatus(habit, selectedDate, today) !== "NOT_SCHEDULED" || habit.archivedAt === null).map((habit) => (
                  <tr key={habit.id} className="border-t border-zinc-100 dark:border-zinc-800">
                    <td className="max-w-32 py-3 pr-3">
                      <p className="truncate font-medium">{habit.name}</p>
                    </td>
                    {weekDays.map((day) => {
                      const status = effectiveStatus(habit, day, today);
                      const symbol = status === "COMPLETED" ? "✓" : status === "MISSED" ? "✗" : status === "PENDING" ? "○" : status === "UPCOMING" ? "·" : "–";
                      return (
                        <td key={day} className="py-3 text-center">
                          <button
                            onClick={() => navigate(day)}
                            className={`grid size-7 place-items-center rounded-full text-xs ${
                              status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-700"
                                : status === "MISSED"
                                  ? "bg-red-100 text-red-600"
                                  : "bg-zinc-100 text-zinc-400 dark:bg-zinc-800"
                            }`}
                            aria-label={`${habit.name}, ${day}: ${status}`}
                          >
                            {symbol}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
