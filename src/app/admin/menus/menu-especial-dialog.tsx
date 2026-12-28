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
import { createMenuEspecial, updateMenuEspecial } from "./actions";
import type { VariantProps } from "class-variance-authority";

type MenuEspecial = {
  id: string;
  nombre: string;
  precio: number;
  tipo: string | null;
  orden: number;
  startsOn: string | null;
  endsOn: string | null;
};

export function MenuEspecialDialog({
  triggerLabel,
  triggerVariant = "default",
  triggerSize = "default",
  menuEspecial,
}: {
  triggerLabel: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  menuEspecial?: MenuEspecial;
}) {
  const [open, setOpen] = useState(false);
  const initialValues = () => ({ nombre: menuEspecial?.nombre ?? "", precio: String(menuEspecial?.precio ?? ""), tipo: menuEspecial?.tipo ?? "", orden: String(menuEspecial?.orden ?? 0), startsOn: menuEspecial?.startsOn ?? "", endsOn: menuEspecial?.endsOn ?? "" });
  const [values, setValues] = useState(initialValues);
  const action = menuEspecial ? updateMenuEspecial : createMenuEspecial;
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
    <Dialog open={open} onOpenChange={next => { if (next) setValues(initialValues()); setOpen(next); }}>
      <DialogTrigger render={<Button variant={triggerVariant} size={triggerSize} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {menuEspecial ? "Editar menú especial" : "Nuevo menú especial"}
          </DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} className="space-y-4">
          {menuEspecial && <input type="hidden" name="id" value={menuEspecial.id} />}

          <div className="space-y-2">
            <Label htmlFor="nombre">Nombre</Label>
            <Input
              id="nombre"
              name="nombre"
              value={values.nombre} onChange={event => setValues({ ...values, nombre: event.target.value })}
              placeholder="Menú San Valentín, Menú de Navidad..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="precio">Precio (€)</Label>
              <Input
                id="precio"
                name="precio"
                type="number"
                step="0.01"
                min="0"
                value={values.precio} onChange={event => setValues({ ...values, precio: event.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tipo">Tipo (opcional)</Label>
              <Input
                id="tipo"
                name="tipo"
                value={values.tipo} onChange={event => setValues({ ...values, tipo: event.target.value })}
                placeholder="San Valentín, Grupos..."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="orden">Orden</Label>
            <Input
              id="orden"
              name="orden"
              type="number"
              value={values.orden} onChange={event => setValues({ ...values, orden: event.target.value })}
            />
          </div>

          <fieldset className="space-y-3 rounded-md border border-border p-3"><legend>Vigencia opcional</legend>
            <p className="text-sm text-muted-foreground">Sin fechas, el menú no tiene límite de vigencia. Se incluyen los días de inicio y fin, según la zona horaria del restaurante.</p>
            <label className="block space-y-2 text-sm">Fecha de inicio<Input name="startsOn" type="date" value={values.startsOn} onChange={event => setValues({ ...values, startsOn: event.target.value })} /></label>
            <label className="block space-y-2 text-sm">Fecha de fin<Input name="endsOn" type="date" value={values.endsOn} onChange={event => setValues({ ...values, endsOn: event.target.value })} /></label>
          </fieldset>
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
