"use client";

import { formatServiceDate } from "@/lib/service-date";
import { formatPrice } from "@/lib/utils";
import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { useState } from "react";
import Link from "next/link";
import { Textarea } from "@/components/ui/textarea";
import { PreparationList } from "@/components/site/preparation-list";
import type { MenuEntryWithFood } from "@/lib/menu-entries";
import { Eye } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { updateDailyMenu } from "./actions";
import { DynamicListField } from "@/components/admin/dynamic-list-field";
import type { DailyMenu } from "@/generated/prisma/client";

export function DailyMenuForm({
  dailyMenu,
  serviceDate,
  starters,
  mains,
  rices,
}: {
  dailyMenu: (DailyMenu & { entries: MenuEntryWithFood[] }) | null;
  serviceDate: string;
  starters: string[];
  mains: string[];
  rices: string[];
}) {
  const [state, formAction, isPending] = useAdminAction(updateDailyMenu, {
    error: null,
    success: false,
  });
  const [showPreview, setShowPreview] = useState(false);
  const [preview, setPreview] = useState({
    serviceDate: dailyMenu?.serviceDate ?? serviceDate,
    published: dailyMenu?.published === true && dailyMenu.serviceDate !== null,
    price: String(dailyMenu?.price ?? 12.95),
    riceSupplement: String(dailyMenu?.riceSupplement ?? 3),
    conditionsText: dailyMenu?.conditionsText ?? "",
    starters,
    mains,
    rices,
  });

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      {dailyMenu && <input type="hidden" name="id" value={dailyMenu.id} />}

      {dailyMenu && !dailyMenu.serviceDate && (
        <p className="rounded-md border border-border bg-secondary/40 p-3 text-sm text-muted-foreground">
          Este menú anterior no tenía fecha. Asígnale una fecha para programarlo;
          no se muestra en la web mientras no coincida con el día actual.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="serviceDate">Fecha de servicio</Label>
          <Input
            id="serviceDate"
            name="serviceDate"
            type="date"
            value={preview.serviceDate}
            onChange={event => setPreview({ ...preview, serviceDate: event.target.value })}
            required
          />
        </div>
        <label className="flex items-center justify-between gap-4 rounded-md border border-border px-4 py-3">
          <span>
            <span className="block font-medium text-foreground">
              Publicar en la web
            </span>
            <span className="block text-sm text-muted-foreground">
              Actívalo y pulsa Guardar y publicar. Solo aparecerá en su fecha de servicio.
            </span>
          </span>
          <Switch
            aria-label="Publicar en la web en la fecha de servicio"
            name="published"
            checked={preview.published}
            onCheckedChange={published => setPreview({ ...preview, published })}
          />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="price">Precio menú estándar (€)</Label>
          <Input
            id="price"
            name="price"
            type="number"
            step="0.01"
            min="0"
            value={preview.price}
            onChange={event => setPreview({ ...preview, price: event.target.value })}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="riceSupplement">Suplemento con arroz (€)</Label>
          <Input
            id="riceSupplement"
            name="riceSupplement"
            type="number"
            step="0.01"
            min="0"
            value={preview.riceSupplement}
            onChange={event => setPreview({ ...preview, riceSupplement: event.target.value })}
            required
          />
        </div>
      </div>

      {dailyMenu && <div className="space-y-2 rounded-md border border-border p-4"><p className="text-sm">{dailyMenu.structuredEntries ? "Este menú usa preparaciones vinculadas a la carta o propias. Los textos anteriores se conservan." : "Este menú sigue usando su contenido anterior."}</p><Link href={`/admin/preparaciones/daily/${dailyMenu.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline">Gestionar preparaciones e información alimentaria</Link></div>}
      {!dailyMenu && <p className="text-sm text-muted-foreground">Guarda el borrador para poder añadir preparaciones vinculadas a la carta o revisar información alimentaria.</p>}
      {!dailyMenu?.structuredEntries && <div className="grid gap-6 xl:grid-cols-3">
        <DynamicListField
          name="starters"
          label="Entrantes"
          defaultItems={starters} value={preview.starters} onItemsChange={starters => setPreview({ ...preview, starters })}
        />
        <DynamicListField
          name="mains"
          label="Principales"
          defaultItems={mains} value={preview.mains} onItemsChange={mains => setPreview({ ...preview, mains })}
        />
        <DynamicListField name="rices" label="Arroces" defaultItems={rices} value={preview.rices} onItemsChange={rices => setPreview({ ...preview, rices })} />
      </div>}

      <div className="space-y-2"><Label htmlFor="conditionsText">Condiciones de este menú</Label><Textarea id="conditionsText" name="conditionsText" value={preview.conditionsText} onChange={event => setPreview({ ...preview, conditionsText: event.target.value })} maxLength={3000} rows={3} /><p className="text-xs text-muted-foreground">Opcional. Escribe solo las condiciones aprobadas por el restaurante. Si está vacío no se mostrará este bloque.</p></div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          aria-expanded={showPreview}
          onClick={() => setShowPreview((shown) => !shown)}
        >
          <Eye className="size-4" aria-hidden="true" />
          {showPreview ? "Ocultar vista previa" : "Vista previa"}
        </Button>
      </div>

      {showPreview && (
        <Card>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">Vista previa de lo que estás editando. Abrirla no guarda ni publica los cambios.</p>
            <p className="text-center text-xs font-medium uppercase text-muted-foreground">
              {preview.published ? "Se publicará al guardar" : "Borrador"} · {preview.serviceDate ? formatServiceDate(preview.serviceDate) : "Sin fecha"}
            </p>
            <h2 className="mt-2 text-center font-heading text-2xl italic text-foreground">
              Menú del Día
            </h2>
            <div className="mt-3 flex justify-center gap-3 text-sm font-semibold text-primary">
              <span>{formatPrice(Number(preview.price) || 0)}</span>
              {(dailyMenu?.structuredEntries ? dailyMenu.entries.some(entry => entry.section === "rices") : preview.rices.some(item => item.trim())) && <span>
                Con arroz: {formatPrice((Number(preview.price) || 0) + (Number(preview.riceSupplement) || 0))}
              </span>}
            </div>
            <div className="mt-6 grid gap-5 xl:grid-cols-3">
              {[
                ["Entrantes", preview.starters],
                ["Principales", preview.mains],
                ["Arroces", preview.rices],
              ].map(([heading, items], index) => (
                <div key={heading as string}>
                  <h3 className="font-medium text-foreground">{heading as string}</h3>
                  {dailyMenu?.structuredEntries ? <div className="mt-2"><PreparationList entries={dailyMenu.entries.filter(entry => entry.section === ["starters", "mains", "rices"][index])} /></div> : <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
                    {(items as string[]).length > 0 ? (
                      (items as string[]).map((item, index) => <li key={index}>{item}</li>)
                    ) : (
                      <li>Sin platos añadidos</li>
                    )}
                  </ul>}
                </div>
              ))}
            </div>
            {preview.conditionsText.trim() && <p className="mt-5 whitespace-pre-line border-t border-border pt-4 text-sm text-muted-foreground">{preview.conditionsText}</p>}
          </CardContent>
        </Card>
      )}

      <FormFeedback error={state.error} pending={isPending} />
      {state.success && !state.error && !isPending && (
        <p role="status" className="text-sm text-primary">Menú del día guardado correctamente.</p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending
          ? "Guardando..."
          : preview.published
            ? "Guardar y publicar"
            : "Guardar borrador"}
      </Button>
    </form>
  );
}
