"use client";

import { useEffect, useState, useTransition } from "react";
import { Download, Upload } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { replaceImportedData, updateSettings } from "@/app/actions";

type ExportData = {
  settings: { timezone: string; theme: "light" | "dark" | "system"; weekStartsOn: number };
  habits: Array<Record<string, unknown>>;
  todos: Array<{
    title: string;
    description: string;
    priority: string;
    status: string;
    category: string;
    dueDate: string | null;
    dueTime: string | null;
    createdAt: string;
    updatedAt: string;
    completedAt: string | null;
  }>;
};

export function SettingsPanel({ initial, exportData }: { initial: ExportData["settings"]; exportData: ExportData }) {
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const theme = value.theme === "system"
      ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
      : value.theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [value.theme]);

  function save(next: Partial<typeof value>) {
    const updated = { ...value, ...next };
    setValue(updated);
    startTransition(async () => {
      await updateSettings(updated);
      toast.success("Settings saved");
    });
  }

  function download(name: string, content: string, type: string) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    download("habit-tracker.json", JSON.stringify(exportData, null, 2), "application/json");
  }

  function exportCsv() {
    const rows: string[] = ["habit,date,completedAt"];
    for (const habit of exportData.habits) {
      const completions = Array.isArray(habit.completions) ? habit.completions as Array<{ date: string; completedAt: string }> : [];
      for (const completion of completions) {
        rows.push(`"${String(habit.name).replaceAll('"', '""')}","${completion.date}","${completion.completedAt ?? ""}"`);
      }
    }
    download("completion-history.csv", rows.join("\n"), "text/csv");
  }

  function importJson(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!window.confirm("Replace existing habits and completion records? To-dos will also be replaced if the file includes them.")) return;
        startTransition(async () => {
          try {
            await replaceImportedData(parsed);
            toast.success("Data imported");
          } catch {
            toast.error("Could not import the data. Check the file and try again.");
          }
        });
      } catch {
        toast.error("Invalid JSON file");
      }
    };
    reader.readAsText(file);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 md:p-6">
      <header>
        <p className="text-sm text-zinc-500">Preferences</p>
        <h1 className="text-2xl font-semibold">Settings</h1>
      </header>

      <Card className="space-y-5 p-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <label className="text-sm font-medium">Theme</label>
            <Select value={value.theme} onValueChange={(theme) => { if (theme !== null) save({ theme }); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Timezone</label>
            <Select value={value.timezone} onValueChange={(timezone) => { if (timezone !== null) save({ timezone }); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"].map((timezone) =>
                  <SelectItem key={timezone} value={timezone}>{timezone}</SelectItem>,
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Week starts on</label>
            <Select value={String(value.weekStartsOn)} onValueChange={(weekStartsOn) => { if (weekStartsOn !== null) save({ weekStartsOn: Number(weekStartsOn) }); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">Monday</SelectItem>
                <SelectItem value="0">Sunday</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-4 font-semibold">Data</h2>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={exportJson}><Download className="mr-2 size-4" />Export JSON</Button>
          <Button variant="outline" onClick={exportCsv}><Download className="mr-2 size-4" />Export CSV</Button>
          <Button variant="outline" disabled={pending} onClick={() => document.getElementById("import-json")?.click()}>
            <Upload className="mr-2 size-4" />Import JSON
          </Button>
          <input
            id="import-json"
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(event) => event.target.files?.[0] && importJson(event.target.files[0])}
          />
        </div>
      </Card>
    </div>
  );
}
