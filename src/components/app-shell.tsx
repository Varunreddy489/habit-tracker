"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CheckSquare2, ListTodo, Settings, Target, Trophy } from "lucide-react";

const links = [
  { href: "/dashboard", label: "Dashboard", icon: BarChart3 },
  { href: "/tracker", label: "Tracker", icon: CheckSquare2 },
  { href: "/trackers", label: "Exclusive", icon: Trophy },
  { href: "/todos", label: "To-Do List", icon: ListTodo },
  { href: "/habits", label: "My Habits", icon: Target },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({
  children,
  theme = "dark",
}: {
  children: React.ReactNode;
  theme?: "light" | "dark" | "system";
}) {
  const pathname = usePathname();

  useEffect(() => {
    const resolved =
      theme === "system"
        ? window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    document.documentElement.classList.toggle("dark", resolved === "dark");
  }, [theme]);

  return (
    <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-56 border-r border-zinc-200/70 bg-white/90 px-3 py-5 backdrop-blur md:block dark:border-zinc-800 dark:bg-zinc-950/90">
        <Link href="/tracker" className="mb-8 flex items-center gap-2 px-3">
          <span className="grid size-8 place-items-center rounded-xl bg-blue-600 text-white">
            <CheckSquare2 className="size-4" />
          </span>
          <span className="font-semibold">Habit Tracker</span>
        </Link>
        <nav className="space-y-1">
          {links.map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-zinc-100 text-zinc-950 dark:bg-zinc-800 dark:text-white"
                    : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:hover:bg-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="pb-20 md:ml-56 md:pb-0">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-zinc-200 bg-white px-2 py-2 md:hidden dark:border-zinc-800 dark:bg-zinc-950">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-1 flex-col items-center gap-1 rounded-lg py-1 text-[11px] ${
                active ? "text-blue-600" : "text-zinc-500"
              }`}
            >
              <Icon className="size-5" />
              {label === "My Habits" ? "Habits" : label === "To-Do List" ? "Tasks" : label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
