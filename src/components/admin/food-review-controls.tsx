"use client";

import { useState } from "react";

export function ReviewControls({ date, confirmName, clearName, label }: { date?: Date | null; confirmName: string; clearName: string; label: string }) {
  const [choice, setChoice] = useState<"keep" | "confirm" | "clear">("keep");
  return <div className="space-y-2 border-t border-border pt-3">
    <p className="text-xs text-muted-foreground">{date ? `Última confirmación guardada: ${new Intl.DateTimeFormat("es-ES", { dateStyle: "medium", timeZone: "Europe/Madrid" }).format(date)}. Si has cambiado datos relevantes, debes volver a confirmarlos.` : "Información pendiente de revisión."}</p>
    {!date && <p className="text-xs text-muted-foreground">Pendiente significa que el restaurante aún no ha confirmado esta información; no significa que el plato esté oculto. Confirma solo los datos que hayas comprobado.</p>}
    <label className="flex min-h-11 items-center gap-2 text-sm font-medium"><input type="checkbox" name={confirmName} checked={choice === "confirm"} onChange={event => setChoice(event.target.checked ? "confirm" : "keep")} className="size-4 shrink-0 accent-primary" />{label}</label>
    {date && <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={clearName} checked={choice === "clear"} onChange={event => setChoice(event.target.checked ? "clear" : "keep")} className="size-4 shrink-0 accent-primary" />Marcar como pendiente de revisión</label>}
  </div>;
}
