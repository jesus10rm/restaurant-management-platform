"use client";

import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { Button } from "@/components/ui/button";
import { DynamicListField } from "@/components/admin/dynamic-list-field";
import { updateEntradasMenu } from "./actions";

export function EntradasMenuForm({ items }: { items: string[] }) {
  const [state, formAction, isPending] = useAdminAction(updateEntradasMenu, {
    error: null,
    success: false,
  });

  return (
    <form aria-busy={isPending} action={formAction} className="space-y-4">
      <DynamicListField
        name="items"
        label="Platos para compartir al centro"
        defaultItems={items}
      />

      <FormFeedback error={state.error} pending={isPending} />
      {state.success && !state.error && !isPending && (
        <p role="status" className="text-sm text-primary">Entradas guardadas correctamente.</p>
      )}

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar entradas"}
      </Button>
    </form>
  );
}
