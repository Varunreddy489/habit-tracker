import { AppShell } from "@/components/app-shell";
import { TodoList } from "@/components/todo-list";
import { prisma } from "@/lib/prisma";
import { getTodoDelegate } from "@/lib/todo-db";
import { dateKey } from "@/lib/dates";

export const instant = false;

export default async function TodosPage() {
  const [settings, todos] = await Promise.all([
    prisma.settings.findUnique({ where: { id: "default" } }),
    getTodoDelegate().findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <AppShell theme={(settings?.theme as "light" | "dark" | "system") ?? "dark"}>
      <TodoList
        todos={todos}
        timezone={settings?.timezone ?? "UTC"}
        today={dateKey(new Date(), settings?.timezone ?? "UTC")}
      />
    </AppShell>
  );
}
