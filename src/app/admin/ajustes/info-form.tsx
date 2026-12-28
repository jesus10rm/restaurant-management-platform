"use client";

import { FormFeedback } from "@/components/admin/form-feedback";
import { useAdminAction } from "@/components/admin/use-admin-action";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { updateRestaurantInfo } from "./actions";
import type { RestaurantInfo } from "@/generated/prisma/client";

export function InfoForm({ info }: { info: RestaurantInfo | null }) {
  const [state, formAction, isPending] = useAdminAction(
    updateRestaurantInfo,
    { error: null, success: false }
  );

  return (
    <form
      key={info?.updatedAt.getTime() ?? "new"}
      action={formAction}
      onReset={event => event.preventDefault()}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nombre</Label>
          <Input id="name" name="name" defaultValue={info?.name} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="tagline">Eslogan</Label>
          <Input id="tagline" name="tagline" defaultValue={info?.tagline ?? ""} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descripción</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={info?.description ?? ""}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Dirección</Label>
        <Input
          id="address"
          name="address"
          defaultValue={info?.address}
          required
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="timeZone">Zona horaria del restaurante</Label>
        <Input
          id="timeZone"
          name="timeZone"
          defaultValue={info?.timeZone ?? "Europe/Madrid"}
          placeholder="Europe/Madrid"
          required
        />
        <p className="text-xs text-muted-foreground">
          Usa Europe/Madrid para la península y Baleares, o Atlantic/Canary para Canarias. Determina el día y la hora del restaurante.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input id="phone" name="phone" defaultValue={info?.phone} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            defaultValue={info?.email}
            required
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="instagram">Instagram (URL)</Label>
          <Input
            id="instagram"
            name="instagram"
            defaultValue={info?.instagram ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="facebook">Facebook (URL)</Label>
          <Input
            id="facebook"
            name="facebook"
            defaultValue={info?.facebook ?? ""}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="latitude">Latitud</Label>
          <Input
            id="latitude"
            name="latitude"
            type="number"
            step="any"
            defaultValue={info?.latitude ?? ""}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="longitude">Longitud</Label>
          <Input
            id="longitude"
            name="longitude"
            type="number"
            step="any"
            defaultValue={info?.longitude ?? ""}
          />
        </div>
      </div>

      <fieldset className="space-y-2 border-t border-border pt-4">
        <legend className="font-medium">Información sobre alérgenos</legend>
        <Label htmlFor="allergenNotice">Aviso de alérgenos para carta y menús</Label>
        <Textarea id="allergenNotice" name="allergenNotice" defaultValue={info?.allergenNotice ?? ""} maxLength={3000} rows={4} aria-describedby="allergen-notice-help" />
        <p id="allergen-notice-help" className="text-xs text-muted-foreground">Opcional. Escribe el texto aprobado por el restaurante para orientar a personas con alergias o intolerancias y explicar cómo consultar al personal. No prometas garantías que el restaurante no pueda confirmar. Si lo dejas vacío, no se mostrará ningún aviso.</p>
      </fieldset>
      <FormFeedback error={state.error} pending={isPending} />
      {state.success && !state.error && !isPending && (
        <p role="status" className="text-sm text-primary">Datos guardados correctamente.</p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar datos"}
      </Button>
    </form>
  );
}
