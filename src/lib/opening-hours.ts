import { getServiceDate } from "@/lib/service-date";

export const DAY_NAMES = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
] as const;

export function groupOpeningHoursByDay<T extends { dayOfWeek: number }>(
  hours: readonly T[]
) {
  return DAY_NAMES.map((dayName, dayOfWeek) => ({
    dayOfWeek,
    dayName,
    shifts: hours.filter((hour) => hour.dayOfWeek === dayOfWeek),
  }));
}

export function getTodayOpeningHours<T extends { dayOfWeek: number }>(
  hoursByDay: readonly T[],
  options: { date?: Date; timeZone?: string } = {}
) {
  const localDate = getServiceDate(
    options.date ?? new Date(),
    options.timeZone ?? "Europe/Madrid"
  );
  const [year, month, day] = localDate.split("-").map(Number);
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  return hoursByDay.find((entry) => entry.dayOfWeek === dayOfWeek);
}