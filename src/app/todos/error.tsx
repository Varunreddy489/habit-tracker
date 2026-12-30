"use client";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";

export default function TasksError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-3 p-6">
        <h1 className="text-xl font-semibold">Could not load tasks</h1>
        <p className="text-sm text-muted-foreground">Please try again. If the schema was just updated, restart the development server.</p>
        <Button onClick={reset}>Try again</Button>
      </div>
    </AppShell>
  );
}
