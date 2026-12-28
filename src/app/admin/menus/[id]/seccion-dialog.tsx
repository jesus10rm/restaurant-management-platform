"use client";

import { toast } from "sonner";
import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createSeccion, updateSeccion } from "../actions";
import type { VariantProps } from "class-variance-authority";

type Seccion = { id: string; nombre: string; orden: number };

export function SeccionDialog({
  triggerLabel,
  triggerVariant = "default",
  triggerSize = "default",
  seccion,
  menuEspecialId,
}: {
  triggerLabel: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  seccion?: Seccion;
  menuEspecialId: string;
}) {
  const [open, setOpen] = useState(false);
  const action = seccion ? updateSeccion : createSeccion;
  const [state, formAction, isPending] = useAdminAction(action, {
    error: null,
  });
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
      <DialogTrigger render={<Button variant={triggerVariant} size={triggerSize} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{seccion ? "Editar sección" : "Nueva sección"}</DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} className="space-y-4">
          {seccion && <input type="hidden" name="id" value={seccion.id} />}
          {!seccion && (
            <input type="hidden" name="menuEspecialId" value={menuEspecialId} />
          )}

          <div className="space-y-2">
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              name="nombre"
              defaultValue={seccion?.nombre}
              placeholder="Entradas de menús / Al centro, Principales a elegir..."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="orden">Orden</Label>
            <Input
              id="orden"
              name="orden"
              type="number"
              defaultValue={seccion?.orden ?? 0}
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
