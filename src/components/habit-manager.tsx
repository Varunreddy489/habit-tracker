"use client";

import { useTransition } from "react";
import { MoreHorizontal, Pause, Play, Archive, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { HabitDialog } from "./habit-dialog";
import { archiveHabit, deleteHabit, pauseHabit, resumeHabit } from "@/app/actions";

type HabitItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  icon: string;
  scheduleType: "DAILY" | "WEEKDAYS" | "WEEKLY";
  weeklyTarget: number;
  startDate: Date;
  archivedAt: Date | null;
  schedules: { dayOfWeek: number | null }[];
  pauses: { endDate: Date | null }[];
};

export function HabitManager({ habits }: { habits: HabitItem[] }) {
  const [pending, startTransition] = useTransition();
  function run(action: () => Promise<void>, message: string) {
    startTransition(async () => {
      await action();
      toast.success(message);
    });
  }

  return (
    <div className="space-y-3">
      {habits.map((habit) => {
        const paused = habit.pauses.some((pause) => pause.endDate === null);
        return (
          <Card key={habit.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
            <div className="size-11 shrink-0 rounded-xl" style={{ backgroundColor: `${habit.color}20`, border: `1px solid ${habit.color}40` }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="font-semibold">{habit.name}</p>
                {habit.archivedAt && <Badge variant="secondary">Archived</Badge>}
                {paused && <Badge variant="outline">Paused</Badge>}
              </div>
              <p className="truncate text-sm text-zinc-500">{habit.description || habit.category}</p>
              <p className="mt-1 text-xs text-zinc-400">
                {habit.scheduleType === "DAILY"
                  ? "Every day"
                  : habit.scheduleType === "WEEKLY"
                    ? `${habit.weeklyTarget} times per week`
                    : `${habit.schedules.map((schedule) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][schedule.dayOfWeek ?? 0]).join(", ")}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <HabitDialog
                habit={{
                  id: habit.id,
                  name: habit.name,
                  description: habit.description,
                  category: habit.category,
                  color: habit.color,
                  icon: habit.icon,
                  scheduleType: habit.scheduleType,
                  weeklyTarget: habit.weeklyTarget,
                  startDate: habit.startDate.toISOString().slice(0, 10),
                  weekdays: habit.schedules.map((schedule) => schedule.dayOfWeek ?? 0),
                }}
                trigger={<Button variant="outline">Edit</Button>}
              />
              {paused ? (
                <Button variant="outline" disabled={pending} onClick={() => run(() => resumeHabit(habit.id, new Date().toISOString().slice(0, 10)), "Habit resumed")}>
                  <Play className="mr-2 size-4" />Resume
                </Button>
              ) : (
                <Button variant="outline" disabled={pending || !!habit.archivedAt} onClick={() => run(() => pauseHabit(habit.id, new Date().toISOString().slice(0, 10)), "Habit paused")}>
                  <Pause className="mr-2 size-4" />Pause
                </Button>
              )}
              {!habit.archivedAt && (
                <Button variant="outline" disabled={pending} onClick={() => run(() => archiveHabit(habit.id), "Habit archived")}>
                  <Archive className="mr-2 size-4" />Archive
                </Button>
              )}
              <Dialog>
                <DialogTrigger render={<Button variant="ghost" size="icon" aria-label="Delete habit" />}>
                  <Trash2 className="size-4 text-red-500" />
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>Delete {habit.name}?</DialogTitle></DialogHeader>
                  <p className="text-sm text-zinc-500">This permanently removes the habit and may remove its historical completion records.</p>
                  <Button variant="destructive" disabled={pending} onClick={() => run(() => deleteHabit(habit.id), "Habit deleted")}>Delete permanently</Button>
                </DialogContent>
              </Dialog>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
