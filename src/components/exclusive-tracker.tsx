"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CalendarDays, Plus, Trash2, Trophy } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/date-picker";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  createExclusiveTracker,
  deleteExclusiveTracker,
  updateExclusiveTracker,
} from "@/app/actions";
import { addDays, dateKey, parseDate, weekStart } from "@/lib/dates";
import { getTrackerRank, nextRank, TRACKER_RANKS } from "@/lib/tracker-ranks";
import { TrackerRankBadge } from "@/components/tracker-rank-badge";
import { ExclusiveCheckIn } from "@/components/exclusive-check-in";

export type ExclusiveTrackerData = {
  id: string;
  name: string;
  startDate: Date;
  color: string;
  entries: Array<{ date: Date }>;
};

export function ExclusiveTrackerManager({
  trackers,
  timezone,
  weekStartsOn,
  today,
}: {
  trackers: ExclusiveTrackerData[];
  timezone: string;
  weekStartsOn: number;
  today: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ExclusiveTrackerData | null>(null);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [color, setColor] = useState("#2563eb");

  function openCreate() {
    setEditing(null);
    setName("");
    setStartDate(dateKey(new Date(), timezone));
    setColor("#2563eb");
    setOpen(true);
  }

  function openEdit(tracker: ExclusiveTrackerData) {
    setEditing(tracker);
    setName(tracker.name);
    setStartDate(tracker.startDate.toISOString().slice(0, 10));
    setColor(tracker.color);
    setOpen(true);
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        if (editing) {
          await updateExclusiveTracker(editing.id, { name, startDate, color });
        } else {
          await createExclusiveTracker({ name, startDate, color });
        }
        toast.success(editing ? "Tracker updated" : "Tracker created");
        setOpen(false);
      } catch {
        toast.error("Could not save tracker");
      }
    });
  }

  function remove(id: string) {
    if (!window.confirm("Delete this exclusive tracker and all of its history?")) return;
    startTransition(async () => {
      await deleteExclusiveTracker(id);
      toast.success("Tracker deleted");
    });
  }

  const firstDayOfWeek = weekStart(today, weekStartsOn);
  const weekDays = Array.from({ length: 7 }, (_, index) => addDays(firstDayOfWeek, index));
  const weekDateFormatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const weekLabel = `${weekDateFormatter.format(parseDate(weekDays[0]))} – ${weekDateFormatter.format(parseDate(weekDays[6]))}`;

  return (
    <div className="mx-auto max-w-6xl p-4 md:p-6">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-500">One habit, every hit</p>
          <h1 className="text-2xl font-semibold">Exclusive Trackers</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger render={<Button variant="outline" />}>
              <Trophy className="mr-2 size-4" />View ranks
            </DialogTrigger>
            <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Rank progression</DialogTitle>
                <DialogDescription>
                  Earn ranks by completing your habit on different days. Ranks are based on total hits, not consecutive days.
                </DialogDescription>
              </DialogHeader>
              <ol className="space-y-2">
                {TRACKER_RANKS.map((rank, index) => {
                  const following = TRACKER_RANKS[index + 1];
                  const eligibility = following
                    ? `${rank.minimumHits}–${following.minimumHits - 1} hits`
                    : `${rank.minimumHits}+ hits`;
                  return (
                    <li key={rank.name} className="flex items-center gap-3 rounded-xl border p-3">
                      <TrackerRankBadge rank={rank.name} />
                      <span className="min-w-0 flex-1 font-semibold">{rank.name}</span>
                      <span className="text-sm text-muted-foreground">{eligibility}</span>
                    </li>
                  );
                })}
              </ol>
            </DialogContent>
          </Dialog>
          <Button onClick={openCreate}><Plus className="mr-2 size-4" />New tracker</Button>
        </div>
      </header>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit tracker" : "Create exclusive tracker"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium" htmlFor="tracker-name">Habit name</label>
              <Input id="tracker-name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Hit the gym" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="tracker-start">Start date</label>
                <DatePicker id="tracker-start" label="Start date" max={today} value={startDate} onChange={setStartDate} weekStartsOn={weekStartsOn === 1 ? 1 : 0} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium" htmlFor="tracker-color">Color</label>
                <Input id="tracker-color" type="color" value={color} onChange={(event) => setColor(event.target.value)} />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={pending}>{pending ? "Saving..." : "Save tracker"}</Button>
          </form>
        </DialogContent>
      </Dialog>

      {trackers.length === 0 ? (
        <Card className="grid min-h-72 place-items-center text-center">
          <div>
            <Trophy className="mx-auto mb-3 size-9 text-zinc-300" />
            <p className="font-medium">No exclusive tracker yet</p>
            <p className="mt-1 text-sm text-zinc-500">Create one to track a single habit from day one.</p>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {trackers.map((tracker) => {
            const start = tracker.startDate.toISOString().slice(0, 10);
            const completedCount = tracker.entries.filter((entry) => entry.date >= parseDate(start)).length;
            const rank = getTrackerRank(completedCount);
            const next = nextRank(completedCount);
            const completedDates = new Set(tracker.entries.map((entry) => entry.date.toISOString().slice(0, 10)));

            return (
              <Card key={tracker.id} className="overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm text-zinc-500">Started {start}</p>
                      <h2 className="text-xl font-semibold">{tracker.name}</h2>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(tracker)}>Edit</Button>
                      <Button variant="ghost" size="icon" aria-label={`Delete ${tracker.name}`} onClick={() => remove(tracker.id)}>
                        <Trash2 className="size-4 text-red-500" />
                      </Button>
                    </div>
                  </div>

                  <div className="my-5 grid grid-cols-3 gap-3">
                    <div className="rounded-xl bg-zinc-100 p-3 dark:bg-zinc-800">
                      <p className="text-xs text-zinc-500">Hits</p>
                      <p className="mt-1 text-2xl font-semibold">{completedCount}</p>
                    </div>
                    <div className="min-w-0 rounded-xl p-3" style={{ backgroundColor: `${tracker.color}18` }}>
                      <p className="text-xs text-zinc-500">Rank</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <TrackerRankBadge rank={rank} />
                        <p className="break-words text-base font-semibold">{rank}</p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-100 p-3 dark:bg-zinc-800">
                      <p className="text-xs text-zinc-500">Next rank</p>
                      <p className="mt-1 text-lg font-semibold">{next ? `${next.remaining} left` : "Max"}</p>
                    </div>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">This week</h3>
                      <p className="mt-1 text-xs text-zinc-500">{weekLabel} · Select a day to check in</p>
                    </div>
                    <Link
                      href={`/trackers/${tracker.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
                      aria-label={`View ${tracker.name} calendar`}
                    >
                      <CalendarDays className="size-4" aria-hidden="true" />
                      View calendar
                    </Link>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7" aria-label={`${tracker.name} this week`}>
                    {weekDays.map((day) => (
                      <ExclusiveCheckIn
                        key={day}
                        trackerId={tracker.id}
                        trackerName={tracker.name}
                        day={day}
                        start={start}
                        today={today}
                        timezone={timezone}
                        hit={completedDates.has(day)}
                        showWeekday
                      />
                    ))}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
