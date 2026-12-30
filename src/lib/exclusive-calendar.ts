import { addDays, parseDate } from "./dates";

export function getMonthCalendar(month: string, weekStartsOn: number) {
  const firstDay = `${month}-01`;
  const date = parseDate(firstDay);
  const daysInMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  const leadingDays = (date.getUTCDay() - weekStartsOn + 7) % 7;

  return {
    previousMonth: addDays(firstDay, -1).slice(0, 7),
    nextMonth: addDays(firstDay, daysInMonth).slice(0, 7),
    days: [
      ...Array<null>(leadingDays).fill(null),
      ...Array.from({ length: daysInMonth }, (_, index) => addDays(firstDay, index)),
    ],
  };
}
