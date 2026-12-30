"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/date-picker";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { createHabit, updateHabit } from "@/app/actions";

type HabitValue = {
  id?: string;
  name: string;
  description: string;
  category: string;
  color: string;
  icon: string;
  scheduleType: "DAILY" | "WEEKDAYS" | "WEEKLY";
  weeklyTarget: number;
  startDate: string;
  weekdays: number[];
};

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function HabitDialog({ habit, trigger }: { habit?: HabitValue; trigger?: React.ReactElement }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState<HabitValue>(
    habit ?? {
      name: "",
      description: "",
      category: "General",
      color: "#2563eb",
      icon: "circle",
      scheduleType: "DAILY",
      weeklyTarget: 3,
      startDate: new Date().toISOString().slice(0, 10),
      weekdays: [1, 3, 5],
    },
  );

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      try {
        if (value.id) await updateHabit(value.id, value);
        else await createHabit(value);
        toast.success(value.id ? "Habit updated" : "Habit created");
        setOpen(false);
      } catch {
        toast.error("Could not save the habit");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger ?? <Button><Plus className="mr-2 size-4" />New habit</Button>} />
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{value.id ? "Edit habit" : "Create habit"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="habit-name">Name</label>
            <Input id="habit-name" required value={value.name} onChange={(e) => setValue({ ...value, name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium" htmlFor="habit-description">Description</label>
            <Input id="habit-description" value={value.description} onChange={(e) => setValue({ ...value, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Category</label>
              <Input value={value.category} onChange={(e) => setValue({ ...value, category: e.target.value })} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Color</label>
              <Input type="color" value={value.color} onChange={(e) => setValue({ ...value, color: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Schedule</label>
              <Select value={value.scheduleType} onValueChange={(scheduleType) => {
                if (scheduleType !== null) setValue({ ...value, scheduleType });
              }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">Daily</SelectItem>
                  <SelectItem value="WEEKDAYS">Specific weekdays</SelectItem>
                  <SelectItem value="WEEKLY">Weekly frequency</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium" htmlFor="habit-start">Start date</label>
              <DatePicker id="habit-start" label="Start date" value={value.startDate} onChange={(startDate) => setValue({ ...value, startDate })} />
            </div>
          </div>
          {value.scheduleType === "WEEKLY" && (
            <div className="space-y-1">
              <label className="text-sm font-medium">Weekly target</label>
              <Input type="number" min={1} max={7} value={value.weeklyTarget} onChange={(e) => setValue({ ...value, weeklyTarget: Number(e.target.value) })} />
            </div>
          )}
          {value.scheduleType === "WEEKDAYS" && (
            <div>
              <p className="mb-2 text-sm font-medium">Weekdays</p>
              <div className="flex flex-wrap gap-2">
                {days.map((day, index) => (
                  <label key={day} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                    <Checkbox
                      checked={value.weekdays.includes(index)}
                      onCheckedChange={(checked) =>
                        setValue({
                          ...value,
                          weekdays: checked
                            ? [...value.weekdays, index]
                            : value.weekdays.filter((weekday) => weekday !== index),
                        })
                      }
                    />
                    {day}
                  </label>
                ))}
              </div>
            </div>
          )}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : value.id ? "Save changes" : "Create habit"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
