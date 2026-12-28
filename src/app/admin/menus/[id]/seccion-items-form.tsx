"use client";

import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { Button } from "@/components/ui/button";
import { DynamicListField } from "@/components/admin/dynamic-list-field";
import { updateSeccionItems } from "../actions";

export function SeccionItemsForm({
  seccionId,
  items,
}: {
  seccionId: string;
  items: string[];
}) {
  const [state, formAction, isPending] = useAdminAction(updateSeccionItems, {
    error: null,
    success: false,
  });

  return (
    <form aria-busy={isPending} action={formAction} className="space-y-4">
      <input type="hidden" name="seccionId" value={seccionId} />

      <DynamicListField name="items" label="Platos" defaultItems={items} />

      <FormFeedback error={state.error} pending={isPending} />
      {state.success && !state.error && !isPending && (
        <p role="status" className="text-sm text-primary">Platos guardados correctamente.</p>
      )}

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar platos"}
      </Button>
    </form>
  );
}
