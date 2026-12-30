"use client";

import Link from "next/link";
import { Flame, Target, Trophy, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HabitWithHistory } from "@/lib/habits";
import { effectiveStatus } from "@/lib/habits";
import { addDays, weekStart } from "@/lib/dates";
import type { Todo } from "@prisma/client";
import { TodoDashboard } from "@/components/todo-dashboard";

type Props = {
  habits: HabitWithHistory[];
  todos: Todo[];
  today: string;
  timezone: string;
  weekStartsOn: number;
};

export function Dashboard({ habits, todos, today, timezone, weekStartsOn }: Props) {
  const start = weekStart(today, weekStartsOn);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const chartData = days.map((day) => {
    const scheduled = habits.filter((habit) => effectiveStatus(habit, day, today) !== "NOT_SCHEDULED");
    const completed = scheduled.filter((habit) => effectiveStatus(habit, day, today) === "COMPLETED").length;
    const missed = scheduled.filter((habit) => effectiveStatus(habit, day, today) === "MISSED").length;
    const pending = scheduled.filter((habit) => effectiveStatus(habit, day, today) === "PENDING").length;
    return {
      day: new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`)),
      completed,
      missed,
      pending,
    };
  });

  const occurrences = habits.flatMap((habit) =>
    days.map((day) => effectiveStatus(habit, day, today)).filter((status) =>
      ["COMPLETED", "MISSED", "PENDING"].includes(status),
    ),
  );
  const completedCount = occurrences.filter((status) => status === "COMPLETED").length;
  const missedCount = occurrences.filter((status) => status === "MISSED").length;
  const eligibleCount = occurrences.filter((status) => status !== "PENDING").length;
  const percentage = eligibleCount ? Math.round((completedCount / eligibleCount) * 100) : 0;

  const heatmap = Array.from({ length: 12 * 7 }, (_, i) => addDays(today, i - 83));

  return (
    <div className="mx-auto max-w-[1400px] p-4 md:p-6">
      <header className="mb-6">
        <p className="text-sm text-zinc-500">Overview</p>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
      </header>

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Weekly completion", value: `${percentage}%`, icon: Target, color: "text-blue-600" },
          { label: "Completed", value: completedCount, icon: Trophy, color: "text-emerald-600" },
          { label: "Missed", value: missedCount, icon: Flame, color: "text-red-500" },
          { label: "Active habits", value: habits.filter((habit) => !habit.archivedAt).length, icon: TrendingUp, color: "text-violet-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-zinc-500">{label}</p>
                <p className="mt-1 text-3xl font-semibold">{value}</p>
              </div>
              <Icon className={`size-5 ${color}`} />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <Card className="p-5">
          <h2 className="mb-4 font-semibold">This week</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip />
                <Bar dataKey="completed" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="missed" stackId="a" fill="#ef4444" />
                <Bar dataKey="pending" stackId="a" fill="#d4d4d8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-semibold">Habit performance</h2>
          <div className="space-y-4">
            {habits.filter((habit) => !habit.archivedAt).slice(0, 6).map((habit) => {
              const results = days.map((day) => effectiveStatus(habit, day, today));
              const rate = results.filter((status) => status === "COMPLETED").length
                ? Math.round((results.filter((status) => status === "COMPLETED").length / results.filter((status) => ["COMPLETED", "MISSED"].includes(status)).length) * 100) || 0
                : 0;
              return (
                <div key={habit.id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="truncate font-medium">{habit.name}</span>
                    <span className="text-zinc-500">{rate}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div className="h-full rounded-full" style={{ width: `${rate}%`, backgroundColor: habit.color }} />
                  </div>
                </div>
              );
            })}
            {!habits.length && <p className="text-sm text-zinc-500">Create a habit to see performance.</p>}
          </div>
        </Card>
      </div>

      <Card className="mt-5 p-5">
        <h2 className="mb-4 font-semibold">Activity</h2>
        <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto">
          {heatmap.map((day) => {
            const scheduled = habits.filter((habit) => effectiveStatus(habit, day, today) !== "NOT_SCHEDULED");
            const completed = scheduled.filter((habit) => effectiveStatus(habit, day, today) === "COMPLETED").length;
            const percent = scheduled.length ? completed / scheduled.length : -1;
            const color = day > today ? "bg-zinc-100 dark:bg-zinc-900" : percent < 0 ? "bg-zinc-100 dark:bg-zinc-900" : percent === 1 ? "bg-emerald-600" : percent >= 0.5 ? "bg-emerald-400" : completed > 0 ? "bg-emerald-200" : "bg-red-300";
            return (
              <Link
                key={day}
                href={`/tracker?date=${day}`}
                title={`${day}: ${scheduled.length ? `${completed}/${scheduled.length} completed` : "No scheduled habits"}`}
                aria-label={`${day}, ${scheduled.length ? `${completed} of ${scheduled.length} completed` : "no scheduled habits"}`}
                className={`size-3.5 rounded-[3px] ${color}`}
              />
            );
          })}
        </div>
      </Card>
      <TodoDashboard todos={todos} habits={habits} today={today} timezone={timezone} weekStartsOn={weekStartsOn} />
    </div>
  );
}
