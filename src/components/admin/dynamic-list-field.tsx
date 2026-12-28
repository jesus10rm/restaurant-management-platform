"use client";
import { useId, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function DynamicListField({ name, label, defaultItems, value, onItemsChange }: {
  name: string; label: string; defaultItems: string[];
  value?: string[]; onItemsChange?: (items: string[]) => void;
}) {
  const id = useId();
  const [localItems, setLocalItems] = useState(defaultItems.length ? defaultItems : [""]);
  const items = value ?? localItems;
  const update = onItemsChange ?? setLocalItems;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={id + index} className="flex gap-2">
            <label className="sr-only" htmlFor={id + index}>{label}: plato {index + 1}</label>
            <Input id={id + index} name={name} value={item} placeholder="Nombre del plato"
              onChange={event => update(items.map((v, i) => i === index ? event.target.value : v))} />
            <Button type="button" variant="ghost" size="icon"
              aria-label={"Eliminar " + label.toLowerCase() + ": " + (item || "plato " + (index + 1))}
              onClick={() => update(items.filter((_, i) => i !== index))}>
              <Trash2 className="size-4 text-destructive" />
            </Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => update([...items, ""])}>
        <Plus className="size-4" /> Añadir plato
      </Button>
    </fieldset>
  );
}
