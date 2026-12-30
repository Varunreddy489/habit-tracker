import { AppShell } from "@/components/app-shell";

export default function LoadingTasks() {
  return (
    <AppShell>
      <div className="mx-auto max-w-5xl space-y-5 p-4 md:p-6" role="status" aria-label="Loading tasks">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
        <div className="h-16 animate-pulse rounded-xl bg-muted" />
        <div className="h-40 animate-pulse rounded-xl bg-muted" />
      </div>
    </AppShell>
  );
}
