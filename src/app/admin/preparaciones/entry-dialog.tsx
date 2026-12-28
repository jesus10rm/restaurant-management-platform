"use client";

import { formatPrice } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ReviewControls } from "@/components/admin/food-review-controls";
import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { saveMenuEntry } from "./actions";
import type { MenuEntryWithFood, MenuKind } from "@/lib/menu-entries";

type DishOption = { id: string; name: string; description: string | null; price: number; active: boolean; category: { name: string; active: boolean } };
type Props = { kind: MenuKind; ownerId: string; sections: { id: string; name: string }[]; dishes: DishOption[]; allergens: { id: string; name: string }[]; entry?: MenuEntryWithFood };

export function EntryDialog(props: Props) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={<Button variant={props.entry ? "outline" : "default"} className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-left" />}>{props.entry ? `Editar ${props.entry.menuItem?.name ?? props.entry.name}` : "Añadir preparación"}</DialogTrigger>
    <DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle>{props.entry ? "Editar preparación" : "Añadir preparación"}</DialogTitle></DialogHeader>
      {open && <EntryForm {...props} onSaved={() => setOpen(false)} />}
    </DialogContent>
  </Dialog>;
}

function EntryForm({ kind, ownerId, sections, dishes, allergens, entry, onSaved }: Props & { onSaved: () => void }) {
  const [source, setSource] = useState(entry?.menuItemId ? "reference" : "local");
  const [query, setQuery] = useState("");
  const [selectedDish, setSelectedDish] = useState(entry?.menuItemId ?? "");
  const [values, setValues] = useState({ name: entry?.menuItem?.name ?? entry?.name ?? "", description: entry?.menuItemId ? "" : entry?.description ?? "", section: kind === "special" ? entry?.specialSectionId ?? sections[0]?.id ?? "" : entry?.section ?? (kind === "daily" ? sections[0]?.id ?? "" : ""), order: String(entry?.order ?? 0), isVegetarian: !entry?.menuItemId && Boolean(entry?.isVegetarian), isVegan: !entry?.menuItemId && Boolean(entry?.isVegan), isGlutenFree: !entry?.menuItemId && Boolean(entry?.isGlutenFree) });
  const [selectedAllergens, setSelectedAllergens] = useState(entry?.menuItemId ? [] : entry?.allergens.map(a => a.allergenId) ?? []);
  const [dietRevision, setDietRevision] = useState(0), [allergenRevision, setAllergenRevision] = useState(0);
  const [state, action, pending] = useAdminAction(saveMenuEntry, { error: null });
  const wasPending = useRef(false);
  useEffect(() => {
    if (pending) wasPending.current = true;
    else if (wasPending.current) {
      wasPending.current = false;
      if (!state.error) { onSaved(); toast.success("Preparación guardada"); }
    }
  }, [pending, state, onSaved]);
  const normalized = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es");
  const options = dishes.filter(dish => normalized(`${dish.name} ${dish.category.name} ${dish.description ?? ""}`).includes(normalized(query)));
  const selected = dishes.find(dish => dish.id === selectedDish);
  return <form action={action} aria-busy={pending} className="space-y-4" onChange={event => {
    const target = event.target;
    const name = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement ? target.name : "";
    if (["name", "description", "isVegetarian", "isVegan", "isGlutenFree", "source"].includes(name)) setDietRevision(value => value + 1);
    if (["name", "description", "allergens", "source"].includes(name)) setAllergenRevision(value => value + 1);
  }}>
    <input type="hidden" name="kind" value={kind} /><input type="hidden" name="ownerId" value={ownerId} />
    {entry && <><input type="hidden" name="id" value={entry.id} /><input type="hidden" name="version" value={entry.updatedAt.toISOString()} /></>}
    <fieldset className="space-y-2"><legend className="font-medium">Origen de la preparación</legend>
      <label className="flex min-h-11 items-center gap-2"><input type="radio" name="source" value="reference" checked={source === "reference"} onChange={() => setSource("reference")} />Usar plato de la carta</label>
      <label className="flex min-h-11 items-center gap-2"><input type="radio" name="source" value="local" checked={source === "local"} onChange={() => setSource("local")} />Crear preparación para este menú</label>
    </fieldset>
    {source === "reference" ? <div className="space-y-3">
      <p className="text-sm text-muted-foreground">La información alimentaria procede de la carta y refleja sus revisiones actuales. Un plato oculto puede seguir formando parte de este menú. Aquí no se modifica el plato original.</p>
      {entry && !entry.menuItemId && <p className="text-sm text-muted-foreground">Al guardar sustituirás la preparación propia por el plato elegido. Se retirarán sus datos alimentarios locales y se usarán los de la carta.</p>}
      <label className="block space-y-2 text-sm">Buscar plato de carta<Input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Nombre, descripción o categoría" /></label>
      <input type="hidden" name="menuItemId" value={selectedDish} />
      <p role="status" className="text-sm">{selected ? `Seleccionado: ${selected.name}` : "Selecciona un plato"} · {options.length} resultados</p>
      <fieldset className="max-h-64 space-y-2 overflow-y-auto rounded-md border border-border p-3"><legend className="sr-only">Platos de carta disponibles</legend>
        {options.map(dish => <label key={dish.id} className="flex min-h-11 items-start gap-2 py-2 text-sm"><input className="mt-1 shrink-0" type="radio" name="dishChoice" value={dish.id} checked={selectedDish === dish.id} onChange={() => setSelectedDish(dish.id)} /><span><span className="font-medium">{dish.name}</span><span className="block text-muted-foreground">{dish.category.name} · {formatPrice(dish.price)}{(!dish.active || !dish.category.active) && " · Oculto en carta"}</span>{dish.description && <span className="block text-muted-foreground">{dish.description}</span>}</span></label>)}
        {!options.length && <p className="text-sm">No hay platos para esta búsqueda.</p>}
      </fieldset>
    </div> : <div className="space-y-4">
      <label className="block space-y-2 text-sm">Nombre de la preparación<Input name="name" value={values.name} onChange={event => setValues({ ...values, name: event.target.value })} required maxLength={200} /></label>
      <label className="block space-y-2 text-sm">Descripción<Textarea name="description" value={values.description} onChange={event => setValues({ ...values, description: event.target.value })} maxLength={2000} /></label>
      {entry?.menuItemId && <p className="text-sm text-muted-foreground">Al guardar se desvincula de la carta. No se copian sus alérgenos ni revisiones. Guarda primero y vuelve a abrir para revisar esta preparación propia.</p>}
      <fieldset className="space-y-2 rounded-md border border-border p-3"><legend>Características dietarias</legend>
        {([ ["isVegetarian", "Vegetariano"], ["isVegan", "Vegano"], ["isGlutenFree", "Sin gluten"] ] as const).map(([key, label]) => <label key={key} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={key} checked={values[key]} onChange={event => setValues({ ...values, [key]: event.target.checked })} />{label}</label>)}
        {!entry?.menuItemId && <ReviewControls key={dietRevision} date={entry?.dietaryInfoReviewedAt} confirmName="dietaryInfoReviewed" clearName="clearDietaryReview" label="Confirmo las características dietarias indicadas" />}
      </fieldset>
      <fieldset className="space-y-2 rounded-md border border-border p-3"><legend>Alérgenos</legend>
        {[...allergens, ...(entry?.allergens.filter(a => !allergens.some(option => option.id === a.allergenId)).map(a => ({ id: a.allergenId, name: `${a.allergen.name} (inactivo)` })) ?? [])].map(allergen => <label key={allergen.id} className="flex min-h-11 items-center gap-2 text-sm"><input name="allergens" type="checkbox" value={allergen.id} checked={selectedAllergens.includes(allergen.id)} onChange={event => setSelectedAllergens(event.target.checked ? [...selectedAllergens, allergen.id] : selectedAllergens.filter(id => id !== allergen.id))} />{allergen.name}</label>)}
        {!entry?.menuItemId && <ReviewControls key={allergenRevision} date={entry?.allergensReviewedAt} confirmName="allergensReviewed" clearName="clearAllergenReview" label="Confirmo los alérgenos indicados, aunque no haya ninguno declarado" />}
      </fieldset>
    </div>}
    <label className="block space-y-2 text-sm">Sección{kind === "group" ? <Input name="section" value={values.section} onChange={event => setValues({ ...values, section: event.target.value })} placeholder="Opcional, por ejemplo: Principales" maxLength={200} /> : <select name="section" value={values.section} onChange={event => setValues({ ...values, section: event.target.value })} required className="block min-h-11 w-full min-w-0 rounded-md border border-input bg-background px-3">{sections.map(section => <option key={section.id} value={section.id}>{section.name}</option>)}</select>}</label>
    <label className="block space-y-2 text-sm">Orden<Input name="order" type="number" step="1" value={values.order} onChange={event => setValues({ ...values, order: event.target.value })} required /></label>
    <p className="text-sm text-muted-foreground">Si el menú usa estas preparaciones, guardar lo dejará en borrador para que puedas revisar y volver a publicar.</p>
    <FormFeedback error={state.error} pending={pending} />
    <Button type="submit" disabled={pending || (source === "reference" && !selectedDish)}>{pending ? "Guardando..." : "Guardar preparación"}</Button>
  </form>;
}
