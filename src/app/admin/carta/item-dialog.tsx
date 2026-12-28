"use client";

import { toast } from "sonner";
import { FormFeedback } from "@/components/admin/form-feedback";
import { ReviewControls } from "@/components/admin/food-review-controls";
import { useAdminAction } from "@/components/admin/use-admin-action";

import Image from "next/image";
import { isDemoPhoto } from "@/lib/demo-photos";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createItem, updateItem } from "./actions";
import type { VariantProps } from "class-variance-authority";

type MenuItem = {
  id: string;
  updatedAt: Date;
  name: string;
  description: string | null;
  price: number;
  halfPrice: number | null;
  priceUnit: string | null;
  imageUrl: string | null;
  order: number;
  categoryId: string;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  isFeatured: boolean;
  dietaryInfoReviewedAt: Date | null;
  allergensReviewedAt: Date | null;
  allergens: { allergenId: string; allergen: { id: string; name: string } }[];
};

type AllergenOption = { id: string; name: string };

export function ItemDialog({
  triggerLabel,
  triggerVariant = "default",
  triggerSize = "default",
  triggerClassName,
  item,
  categories,
  allergens,
  defaultCategoryId,
}: {
  triggerLabel: ReactNode;
  triggerVariant?: VariantProps<typeof buttonVariants>["variant"];
  triggerSize?: VariantProps<typeof buttonVariants>["size"];
  triggerClassName?: string;
  item?: MenuItem;
  categories: { id: string; name: string }[];
  allergens: AllergenOption[];
  defaultCategoryId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [removeImage, setRemoveImage] = useState(false);
  const [dietRevision, setDietRevision] = useState(0);
  const [allergenRevision, setAllergenRevision] = useState(0);
  const localPreview = useRef<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (localPreview.current) URL.revokeObjectURL(localPreview.current); }, []);
  function changeOpen(next: boolean) {
    if (localPreview.current) URL.revokeObjectURL(localPreview.current);
    localPreview.current = null;
    setPreviewUrl(item?.imageUrl ?? null);
    setRemoveImage(false);
    setOpen(next);
  }
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    item?.imageUrl ?? null
  );
  const action = item ? updateItem : createItem;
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
      if (localPreview.current) URL.revokeObjectURL(localPreview.current);
      localPreview.current = null;
      setOpen(false);
      toast.success("Cambios guardados");
    }
  }, [isPending, state]);

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger
        render={
          <Button
            variant={triggerVariant}
            size={triggerSize}
            className={triggerClassName}
          />
        }
      >
        {triggerLabel}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{item ? "Editar plato" : "Nuevo plato"}</DialogTitle>
        </DialogHeader>
        <form aria-busy={isPending} action={formAction} onReset={event => event.preventDefault()} className="space-y-4" onChange={event => {
          const target = event.target;
          const name = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target.name : "";
          if (["name", "description", "isVegetarian", "isVegan", "isGlutenFree"].includes(name)) setDietRevision(value => value + 1);
          if (["name", "description", "allergens"].includes(name)) setAllergenRevision(value => value + 1);
        }}>
          {item && <input type="hidden" name="id" value={item.id} />}
          {item && <input type="hidden" name="version" value={item.updatedAt.toISOString()} />}
          <p className="text-sm text-muted-foreground">Guardar precios o fotos conserva las revisiones. Cambiar nombre, descripción o información alimentaria exige confirmarla de nuevo; si no, quedará pendiente.</p>

          <div className="space-y-2">
            <Label htmlFor="name">Nombre</Label>
            <Input id="name" name="name" defaultValue={item?.name} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={item?.description ?? ""}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="imageFile">Foto del plato</Label>
            {previewUrl && (
              <Image
                src={previewUrl}
                alt="Vista previa"
                width={640}
                height={256}
                className="h-32 w-full rounded-md border border-border object-cover"
                unoptimized={previewUrl.startsWith("blob:") || isDemoPhoto(previewUrl)}
              />
            )}
            <Input
              ref={fileInput}
              id="imageFile"
              name="imageFile"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (localPreview.current) URL.revokeObjectURL(localPreview.current);
                localPreview.current = file ? URL.createObjectURL(file) : null;
                setRemoveImage(false);
                setPreviewUrl(localPreview.current ?? item?.imageUrl ?? null);
              }}
            />
            <input type="hidden" name="removeImage" value={removeImage ? "on" : ""} />
            {previewUrl && <Button type="button" variant="outline" onClick={() => {
              if (localPreview.current) URL.revokeObjectURL(localPreview.current);
              localPreview.current = null;
              if (fileInput.current) fileInput.current.value = "";
              setPreviewUrl(null);
              setRemoveImage(true);
            }}>Eliminar foto al guardar</Button>}
            <p className="text-xs text-muted-foreground">
              {item
                ? "Sube una imagen nueva solo si quieres reemplazar la actual. JPG, PNG, WEBP o AVIF, máx. 4 MB."
                : "Opcional. JPG, PNG, WEBP o AVIF, máx. 4 MB."}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="price">Precio / ración (€)</Label>
              <Input
                id="price"
                name="price"
                type="number"
                step="0.01"
                min="0"
                defaultValue={item?.price}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="halfPrice">Media ración (€)</Label>
              <Input
                id="halfPrice"
                name="halfPrice"
                type="number"
                step="0.01"
                min="0"
                placeholder="Opcional"
                defaultValue={item?.halfPrice ?? ""}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priceUnit">Unidad de precio</Label>
              <Input
                id="priceUnit"
                name="priceUnit"
                placeholder="p. ej. ud."
                defaultValue={item?.priceUnit ?? ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="order">Orden</Label>
              <Input
                id="order"
                name="order"
                type="number"
                defaultValue={item?.order ?? 0}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoryId">Categoría</Label>
            <Select
              name="categoryId"
              defaultValue={item?.categoryId ?? defaultCategoryId}
              items={Object.fromEntries(
                categories.map((category) => [category.id, category.name])
              )}
            >
              <SelectTrigger id="categoryId" className="w-full">
                <SelectValue placeholder="Selecciona una categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <fieldset className="space-y-3 rounded-md border border-border p-4">
            <legend className="px-1 font-medium text-foreground">
              Características dietarias
            </legend>
            <p className="text-xs text-muted-foreground">
              Solo se mostrarán al cliente cuando marques la información como revisada.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                ["isVegetarian", "Vegetariano", item?.isVegetarian],
                ["isVegan", "Vegano", item?.isVegan],
                ["isGlutenFree", "Sin gluten", item?.isGlutenFree],
              ].map(([name, label, checked]) => (
                <label key={name as string} className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={name as string}
                    defaultChecked={checked as boolean}
                    className="size-4 accent-primary"
                  />
                  {label as string}
                </label>
              ))}
            </div>
            <ReviewControls key={dietRevision} date={item?.dietaryInfoReviewedAt} confirmName="dietaryInfoReviewed" clearName="clearDietaryReview" label="Confirmo las características dietarias indicadas" />
          </fieldset>

          <fieldset className="space-y-3 rounded-md border border-border p-4">
            <legend className="px-1 font-medium text-foreground">Alérgenos</legend>
            <p className="text-xs text-muted-foreground">
              Selecciona solo los confirmados para este plato. No se deducen de la descripción.
            </p>
            <div className="grid gap-1 sm:grid-cols-2">
              {[...allergens, ...(item?.allergens.filter(entry => !allergens.some(option => option.id === entry.allergenId)).map(entry => ({ id: entry.allergenId, name: `${entry.allergen.name} (inactivo; asociación conservada)` })) ?? [])].map((allergen) => (
                <label
                  key={allergen.id}
                  htmlFor={`allergen-${allergen.id}`}
                  className="flex min-h-11 items-center gap-2 text-sm"
                >
                  <input
                    id={`allergen-${allergen.id}`}
                    type="checkbox"
                    name="allergens"
                    value={allergen.id}
                    defaultChecked={item?.allergens.some(
                      (entry) => entry.allergenId === allergen.id
                    )}
                    className="size-4 accent-primary"
                  />
                  {allergen.name}
                </label>
              ))}
              {allergens.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Activa opciones en el catálogo de alérgenos antes de asociarlas.
                </p>
              )}
            </div>
            <ReviewControls key={allergenRevision} date={item?.allergensReviewedAt} confirmName="allergensReviewed" clearName="clearAllergenReview" label="Confirmo los alérgenos indicados, aunque no haya ninguno declarado" />
          </fieldset>

          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="isFeatured" defaultChecked={item?.isFeatured} className="size-4 accent-primary" />Destacado</label>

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
