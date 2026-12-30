"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { format, parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

type DatePickerProps = {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  max?: string;
  clearable?: boolean;
  weekStartsOn?: 0 | 1;
};

export function DatePicker({ id, label, value, onChange, max, clearable, weekStartsOn }: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = value ? parseISO(value) : undefined;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        aria-label={label}
        render={<Button type="button" variant="outline" className={cn("w-full justify-start text-left font-normal", !value && "text-muted-foreground")} />}
      >
        <CalendarDays className="size-4" aria-hidden="true" />
        {selected ? format(selected, "PPP") : "Pick a date"}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4} align="start" className="z-50">
          <Popover.Popup aria-label={`${label} calendar`} className="rounded-lg border bg-popover p-2 text-popover-foreground shadow-md">
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected}
              disabled={max ? { after: parseISO(max) } : undefined}
              weekStartsOn={weekStartsOn}
              onSelect={(date) => {
                if (date) {
                  onChange(format(date, "yyyy-MM-dd"));
                  setOpen(false);
                }
              }}
            />
            {clearable && value && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => {
                onChange("");
                setOpen(false);
              }}>
                Clear date
              </Button>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
