import type { getOpeningHoursByDay } from "@/lib/restaurant";
import { getTodayOpeningHours } from "@/lib/opening-hours";
import { formatShift } from "@/lib/opening-status";

export function HoursTable({
  hoursByDay,
  timeZone,
}: {
  hoursByDay: Awaited<ReturnType<typeof getOpeningHoursByDay>>;
  timeZone: string;
}) {
  const today = getTodayOpeningHours(hoursByDay, { timeZone })?.dayOfWeek;

  return (
    <dl className="divide-y divide-border overflow-hidden rounded-lg border border-border">
      {hoursByDay.map((day) => (
        <div
          key={day.dayOfWeek}
          className={
            "flex flex-wrap items-start justify-between gap-x-4 gap-y-1 px-3 py-3 text-sm" +
            (day.dayOfWeek === today ? " bg-secondary/50 font-medium" : "")
          }
        >
          <dt className="text-foreground">{day.dayName}{day.dayOfWeek === today && <span className="ml-2 text-xs text-primary">Hoy</span>}</dt>
          <dd className="text-muted-foreground">
            {day.shifts.length > 0
              ? day.shifts.map((s, index) => <span className="block" key={index}>{formatShift(s)}</span>)
              : "Cerrado"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
