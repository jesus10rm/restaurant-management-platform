"use client";

import { useState } from "react";
import Link from "next/link";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { duplicateDailyMenu } from "./actions";

export function DuplicateMenuForm({ sourceId }: { sourceId: string }) {
  const [targetDate, setTargetDate] = useState("");
  const [copiedDate, setCopiedDate] = useState("");
  const [state, action, pending] = useAdminAction(async (previous, form) => {
    const result = await duplicateDailyMenu(previous, form);
    if (result.success) setCopiedDate(String(form.get("targetDate")));
    return result;
  }, { error: null });
  return <section id="duplicar-menu" className="scroll-mt-6 space-y-3 rounded-md border border-border p-4" aria-labelledby="duplicate-title">
    <h2 id="duplicate-title" className="font-heading text-xl">Duplicar este menú</h2>
    <p className="text-sm text-muted-foreground">Crea un borrador con el contenido guardado. Las preparaciones propias serán copias independientes pendientes de revisión; los platos vinculados seguirán usando la información de la carta. El original conserva su fecha y publicación. Guarda primero los cambios que quieras copiar.</p>
    <form action={action} aria-busy={pending} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="sourceId" value={sourceId} />
      <label className="space-y-2 text-sm">Fecha de la copia<Input type="date" name="targetDate" required value={targetDate} onChange={event => setTargetDate(event.target.value)} /></label>
      <Button type="submit" disabled={pending}>{pending ? "Duplicando..." : "Crear copia en borrador"}</Button>
      <FormFeedback error={state.error} pending={pending} />
    </form>
    {state.success && copiedDate && <p role="status" className="text-sm">Copia creada. <Link href={`/admin/menu-del-dia?date=${copiedDate}#editar-menu`} className="inline-flex min-h-11 items-center underline">Editar el borrador del {copiedDate}</Link></p>}
  </section>;
}
