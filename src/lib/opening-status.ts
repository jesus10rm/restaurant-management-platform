import { getServiceDate } from "./service-date";

type Day = { dayOfWeek: number; shifts: { opens: string; closes: string }[] };

export function getOpeningStatus(days: Day[], timeZone: string, now: Date) {
  const date = getServiceDate(now, timeZone);
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const minute = Number(parts.find(p => p.type === "hour")!.value) * 60 + Number(parts.find(p => p.type === "minute")!.value);
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  for (const offset of [-1, 0]) {
    const day = days.find(d => d.dayOfWeek === (weekday + offset + 7) % 7);
    for (const shift of day?.shifts ?? []) {
      const start = minutes(shift.opens) + offset * 1440;
      const end = minutes(shift.closes) + offset * 1440 + (shift.closes < shift.opens ? 1440 : 0);
      if (minute >= start && minute < end) return { open: true, closes: shift.closes, tomorrow: end >= 1440 };
    }
  }
  return { open: false, closes: null, tomorrow: false };
}

export function formatShift(shift: { opens: string; closes: string }) {
  return `${shift.opens} – ${shift.closes}${shift.closes < shift.opens ? " (día siguiente)" : ""}`;
}
