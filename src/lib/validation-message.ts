import type { ZodError } from "zod";

const labels: Record<string, string> = {
  name: "Nombre", nombre: "Nombre", order: "Orden", orden: "Orden", price: "Precio",
  precio: "Precio", halfPrice: "Media ración", riceSupplement: "Suplemento de arroz",
  serviceDate: "Fecha de servicio", categoryId: "Categoría", description: "Descripción",
  address: "Dirección", phone: "Teléfono", email: "Email", timeZone: "Zona horaria",
  latitude: "Latitud", longitude: "Longitud", minDiners: "Mínimo de comensales",
  startsOn: "Fecha de inicio", endsOn: "Fecha de fin", conditionsText: "Condiciones", allergenNotice: "Aviso de alérgenos", section: "Sección", source: "Origen de la preparación",
};

export function validationMessage(error: ZodError) {
  const issue = error.issues[0];
  if (!issue) return "Revisa los datos del formulario.";
  const field = labels[String(issue.path[0])] ?? "Campo";
  // Zod's built-in messages may be English. Keep custom Spanish messages, and
  // provide a field-specific fallback instead of exposing technical types.
  const message = /^(Invalid|Too |Expected|Unrecognized)/.test(issue.message)
    ? "revisa el valor introducido." : issue.message;
  return `${field}: ${message}`;
}
