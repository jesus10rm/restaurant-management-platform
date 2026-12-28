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
import { createCategory, updateCategory } from "./actions";
import type { VariantProps } from "class-variance-authority";

type Category = { id: string; name: string; order: number };

export function CategoryDialog({
  triggerLabel,
  triggerVariant = "default",
  triggerSize = "default",
  category,
}: {
  triggerLabel: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  category?: Category;
}) {
  const [open, setOpen] = useState(false);
  const action = category ? updateCategory : createCategory;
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
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button variant={triggerVariant} size={triggerSize} />}>
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {category ? "Editar categoría" : "Nueva categoría"}
          </DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} className="space-y-4">
          {category && <input type="hidden" name="id" value={category.id} />}

          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input
              id="name"
              name="name"
              defaultValue={category?.name}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="order">Orden</Label>
            <Input
              id="order"
              name="order"
              type="number"
              defaultValue={category?.order ?? 0}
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
