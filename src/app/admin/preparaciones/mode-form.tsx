"use client";

import { useAdminAction } from "@/components/admin/use-admin-action";
import { FormFeedback } from "@/components/admin/form-feedback";
import { Button } from "@/components/ui/button";
import { changeMenuMode } from "./actions";
import type { MenuKind } from "@/lib/menu-entries";

export function MenuModeForm({ kind, ownerId, structured }: { kind: MenuKind; ownerId: string; structured: boolean }) {
  const [state, action, pending] = useAdminAction(changeMenuMode, { error: null });
  return <form action={action} className="space-y-3 rounded-md border border-border p-4" aria-busy={pending}>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="ownerId" value={ownerId} /><input type="hidden" name="structuredEntries" value={String(!structured)} />
    <p className="font-medium">{structured ? "Este menú usa las preparaciones de esta página." : "Este menú sigue usando su contenido anterior."}</p>
    <p className="text-sm text-muted-foreground">Puedes preparar la nueva lista sin cambiar el contenido anterior. Al cambiar de contenido, el menú vuelve a borrador para que lo revises y publiques. Ambos contenidos se conservan; no se convierten automáticamente.</p>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input name="confirmMode" type="checkbox" required className="size-4 shrink-0 accent-primary" />{structured ? "Confirmo volver al contenido anterior" : "Confirmo usar las preparaciones de esta página"}</label>
    <Button type="submit" variant="outline" disabled={pending}>{pending ? "Guardando..." : structured ? "Volver al contenido anterior" : "Usar estas preparaciones"}</Button>
    <FormFeedback error={state.error} pending={pending} />
    {state.success && <p role="status" className="text-sm">Contenido cambiado. Revisa el menú antes de publicarlo.</p>}
  </form>;
}
