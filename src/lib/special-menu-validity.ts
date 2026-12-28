import { isValidServiceDate } from "@/lib/service-date";

export function validityError(startsOn?: string | null, endsOn?: string | null) {
  if ((startsOn && !isValidServiceDate(startsOn)) || (endsOn && !isValidServiceDate(endsOn))) return "Introduce fechas de vigencia válidas.";
  if (startsOn && endsOn && startsOn > endsOn) return "La fecha de inicio no puede ser posterior a la fecha de fin.";
  return null;
}
export function specialMenuInDate(menu: { startsOn: string | null; endsOn: string | null }, today: string) {
  return !validityError(menu.startsOn, menu.endsOn) && (!menu.startsOn || today >= menu.startsOn) && (!menu.endsOn || today <= menu.endsOn);
}
export function specialMenuStatus(menu: { activo: boolean; startsOn: string | null; endsOn: string | null }, today: string) {
  return !menu.activo ? "Borrador" : specialMenuInDate(menu, today) ? "Publicado" : "Fuera de vigencia";
}
