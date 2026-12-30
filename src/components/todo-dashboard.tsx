"use client";

import { useMemo, useState } from "react";
import type { Todo } from "@prisma/client";
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { effectiveStatus, type HabitWithHistory } from "@/lib/habits";
import { todoAnalytics, todoDistribution, todoSeries, type TodoPeriod, type TodoSeriesPoint } from "@/lib/todo-analytics";
import { formatTodoLabel, todayTodoSummary } from "@/lib/todo-logic";

function ActivityChart({ title, data, line = false }: { title: string; data: TodoSeriesPoint[]; line?: boolean }) {
  const width = Math.max(500, data.length * 38);
  return (
    <Card className="min-w-0 p-4">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground">Created and completed events; due-task completion rate uses current task status.</p>
      <div className="mt-4 overflow-x-auto">
        <div style={{ width }} className="h-56 max-w-none">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="date" tickLine={false} axisLine={false} fontSize={10} />
              <YAxis yAxisId="count" allowDecimals={false} tickLine={false} axisLine={false} width={30} />
              <YAxis yAxisId="rate" orientation="right" domain={[0, 100]} tickLine={false} axisLine={false} width={35} fontSize={10} />
              <Tooltip />
              {line ? <Line yAxisId="count" type="monotone" dataKey="created" name="Created" stroke="#3b82f6" dot={false} /> : <Bar yAxisId="count" dataKey="created" name="Created" fill="#3b82f6" />}
              {line ? <Line yAxisId="count" type="monotone" dataKey="completed" name="Completed" stroke="#10b981" dot={false} /> : <Bar yAxisId="count" dataKey="completed" name="Completed" fill="#10b981" />}
              <Line yAxisId="rate" type="monotone" dataKey="dueRate" name="Due completion (%)" stroke="#f59e0b" connectNulls={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}

function Distribution({ title, values, field }: { title: string; values: Todo[]; field: "priority" | "category" }) {
  return (
    <Card className="p-4">
      <h3 className="mb-3 font-semibold">{title}</h3>
      <div className="space-y-3">
        {todoDistribution(values, field).map(({ name, count }) => {
          return (
            <div key={name}>
              <div className="mb-1 flex justify-between text-sm"><span>{formatTodoLabel(name)}</span><span>{count}</span></div>
              <div className="h-2 rounded-full bg-muted">
                <div className="h-2 rounded-full bg-blue-500" style={{ width: `${values.length ? (count / values.length) * 100 : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function TodoDashboard({ todos, habits, today, timezone, weekStartsOn }: {
  todos: Todo[];
  habits: HabitWithHistory[];
  today: string;
  timezone: string;
  weekStartsOn: number;
}) {
  const [period, setPeriod] = useState<TodoPeriod>("30");
  const analytics = useMemo(() => todoAnalytics(todos, today, timezone, period), [todos, today, timezone, period]);
  const daily = useMemo(() => todoSeries(todos, analytics.start, today, timezone, weekStartsOn, "day"), [todos, analytics.start, today, timezone, weekStartsOn]);
  const weekly = useMemo(() => todoSeries(todos, analytics.start, today, timezone, weekStartsOn, "week"), [todos, analytics.start, today, timezone, weekStartsOn]);
  const monthly = useMemo(() => todoSeries(todos, analytics.start, today, timezone, weekStartsOn, "month"), [todos, analytics.start, today, timezone, weekStartsOn]);
  const taskToday = todayTodoSummary(todos, today);
  const habitStatuses = habits.filter((habit) => habit.scheduleType !== "WEEKLY")
    .map((habit) => effectiveStatus(habit, today, today))
    .filter((status) => status === "COMPLETED" || status === "PENDING" || status === "MISSED");
  const habitCompleted = habitStatuses.filter((status) => status === "COMPLETED").length;
  const habitPercent = habitStatuses.length ? `${Math.round(habitCompleted / habitStatuses.length * 100)}%` : "N/A";

  return (
    <section className="mt-6 space-y-4" aria-labelledby="task-overview">
      <Card className="p-4">
        <h2 className="font-semibold">Today&apos;s productivity</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <p className="text-sm">Habits: <strong>{habitCompleted}/{habitStatuses.length}</strong> · {habitPercent}
            <span className="mt-1 block text-xs text-muted-foreground">Daily and weekday habits; weekly targets excluded.</span>
          </p>
          <p className="text-sm">Tasks due today: <strong>{taskToday.completed}/{taskToday.total}</strong> · {taskToday.percentage === null ? "N/A" : `${taskToday.percentage}%`}
            <span className="mt-1 block text-xs text-muted-foreground">Completed tasks due today, regardless of completion date.</span>
          </p>
        </div>
      </Card>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 id="task-overview" className="text-xl font-semibold">Tasks overview</h2>
          <p className="text-sm text-muted-foreground">Summary and distributions use tasks created in the selected period.</p>
        </div>
        <label className="grid gap-1 text-xs text-muted-foreground">Period
          <select className="h-9 rounded-lg border bg-background px-2 text-sm" value={period} onChange={(event) => {
            const value = event.target.value;
            if (value === "7" || value === "30" || value === "90" || value === "all") setPeriod(value);
          }}>
            <option value="7">Last 7 days</option><option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option><option value="all">All time</option>
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {[
          ["Total tasks", analytics.total],
          ["Completed", analytics.completed],
          ["Pending / in progress", analytics.pending],
          ["Overdue", analytics.overdue],
          ["Completion rate", analytics.completionRate === null ? "N/A" : `${analytics.completionRate}%`],
          ["Completed in period", analytics.completedInPeriod],
        ].map(([label, value]) => (
          <Card key={label} className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></Card>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Completed in period and charts include tasks created earlier. Due completion is completed tasks divided by tasks due in that period; dates without due tasks have no rate. Reopened tasks no longer count as completed.</p>
      <div className="grid gap-4 xl:grid-cols-2">
        <ActivityChart title="Daily task activity" data={daily} />
        <ActivityChart title="Weekly task activity" data={weekly} />
        <ActivityChart title="Monthly task trends" data={monthly} line />
        <Card className="p-4">
          <h3 className="font-semibold">Completed vs pending</h3>
          <p className="mt-3 text-sm">Completed: {analytics.completed}</p>
          <p className="mt-1 text-sm">Pending or in progress: {analytics.pending}</p>
        </Card>
        <Distribution title="Priority distribution" values={analytics.cohort} field="priority" />
        <Distribution title="Category distribution" values={analytics.cohort} field="category" />
      </div>
    </section>
  );
}
