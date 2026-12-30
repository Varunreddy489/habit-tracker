const DAY_MS = 86_400_000;

export function dateKey(date = new Date(), timezone = "UTC"): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

export function parseDate(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(key: string, amount: number): string {
  return toDateKey(new Date(parseDate(key).getTime() + amount * DAY_MS));
}

export function compareDate(a: string, b: string): number {
  return parseDate(a).getTime() - parseDate(b).getTime();
}

export function weekStart(key: string, weekStartsOn: number): string {
  const date = parseDate(key);
  const day = date.getUTCDay();
  const diff = (day - weekStartsOn + 7) % 7;
  return addDays(key, -diff);
}
