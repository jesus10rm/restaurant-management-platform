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
import { Textarea } from "@/components/ui/textarea";
import { createFixedMenu, updateFixedMenu } from "./actions";
import type { VariantProps } from "class-variance-authority";

type FixedMenu = {
  id: string;
  name: string;
  price: number;
  minDiners: number;
  description: string;
  order: number;
};

export function FixedMenuDialog({
  triggerLabel,
  triggerVariant = "default",
  triggerSize = "default",
  fixedMenu,
}: {
  triggerLabel: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  fixedMenu?: FixedMenu;
}) {
  const [open, setOpen] = useState(false);
  const action = fixedMenu ? updateFixedMenu : createFixedMenu;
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
          <DialogTitle>
            {fixedMenu ? "Editar menú de grupo" : "Nuevo menú de grupo"}
          </DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} className="space-y-4">
          {fixedMenu && <input type="hidden" name="id" value={fixedMenu.id} />}

          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              name="name"
              defaultValue={fixedMenu?.name}
              placeholder="Menú degustación, Menú de temporada..."
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="price">Precio (€)</Label>
              <Input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={fixedMenu?.price}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="minDiners">Mín. personas</Label>
              <Input
                id="minDiners"
                name="minDiners"
                type="number"
                min="1"
                defaultValue={fixedMenu?.minDiners ?? 2}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={fixedMenu?.description}
              placeholder="Qué incluye el menú: entradas, principal, postre, bebidas..."
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="order">Orden</Label>
            <Input
              id="order"
              name="order"
              type="number"
              defaultValue={fixedMenu?.order ?? 0}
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
