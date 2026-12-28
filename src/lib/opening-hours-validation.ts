import { DAY_NAMES } from "@/lib/opening-hours";

type Shift = { dayOfWeek: number; opens: string; closes: string; label: string | null };
export function parseOpeningHours(form: FormData): { rows: Shift[]; error: null } | { error: string; rows?: never } {
  const rows: Shift[] = [];
  const intervals: { start: number; end: number }[] = [];
  const minutes = (value: string) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  for (let day = 0; day < 7; day++) {
    // A full replacement requires all seven day markers; reject truncated forms.
    if (form.get(`day-${day}`) !== "present") return { error: "Faltan días del horario. Recarga el formulario." };
    const closed = form.get(`closed-${day}`) === "on";
    let count = 0;
    for (let shift = 0; shift < 2; shift++) {
      const opens = form.get(`opens-${day}-${shift}`);
      const closes = form.get(`closes-${day}-${shift}`);
      if (!opens && !closes) continue;
      if (closed) return { error: `${DAY_NAMES[day]}: desmarca cerrado para guardar los turnos introducidos.` };
      if (typeof opens !== "string" || typeof closes !== "string" || !opens || !closes) {
        return { error: `${DAY_NAMES[day]}, turno ${shift + 1}: completa apertura y cierre.` };
      }
      if (![opens, closes].every(value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value))) {
        return { error: `${DAY_NAMES[day]}: utiliza horas válidas en formato HH:mm.` };
      }
      if (opens === closes) return { error: `${DAY_NAMES[day]}: apertura y cierre no pueden coincidir.` };
      const start = day * 1440 + minutes(opens);
      const end = day * 1440 + minutes(closes) + (closes < opens ? 1440 : 0);
      intervals.push({ start, end });
      const label = form.get(`label-${day}-${shift}`);
      rows.push({ dayOfWeek: day, opens, closes, label: typeof label === "string" ? label.trim() || null : null });
      count++;
    }
    if (!closed && !count) return { error: `${DAY_NAMES[day]}: añade un turno o marca cerrado.` };
  }
  const week = 7 * 1440;
  for (let a = 0; a < intervals.length; a++) for (let b = a + 1; b < intervals.length; b++) {
    for (const offset of [-week, 0, week]) {
      if (intervals[a].start < intervals[b].end + offset && intervals[b].start + offset < intervals[a].end) {
        return { error: "Hay turnos que se solapan, incluso entre días consecutivos." };
      }
    }
  }
  return { rows, error: null };
}
