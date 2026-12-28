"use client";

import { toast } from "sonner";
import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createAllergen, updateAllergen } from "./actions";
import type { VariantProps } from "class-variance-authority";

type AllergenData = { id: string; name: string; order: number };

export function AllergenDialog({
  triggerLabel,
  allergen,
  triggerVariant = "default",
}: {
  triggerLabel: ReactNode;
  allergen?: AllergenData;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
}) {
  const [open, setOpen] = useState(false);
  const action = allergen ? updateAllergen : createAllergen;
  const [state, formAction, isPending] = useAdminAction(action, { error: null });
  const wasPending = useRef(false);

  useEffect(() => {
    if (isPending) {
      wasPending.current = true;
      return;
    }
    if (wasPending.current && state.error === null) {
      wasPending.current = false;
      setOpen(false);
      toast.success("Cambios guardados");
    }
  }, [isPending, state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={triggerVariant} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{allergen ? "Editar alérgeno" : "Añadir alérgeno"}</DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} className="space-y-4">
          {allergen && <input type="hidden" name="id" value={allergen.id} />}
          {allergen && <p className="text-sm text-muted-foreground">Cambiar el nombre dejará pendiente la revisión de alérgenos de los platos y preparaciones de menú que lo utilizan. Cambiar solo el orden conserva sus revisiones.</p>}
          <div className="space-y-2">
            <Label htmlFor="allergen-name">Nombre</Label>
            <Input
              id="allergen-name"
              name="name"
              defaultValue={allergen?.name}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="allergen-order">Orden</Label>
            <Input
              id="allergen-order"
              name="order"
              type="number"
              defaultValue={allergen?.order ?? 0}
            />
          </div>
          <FormFeedback error={state.error} pending={isPending} />
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
