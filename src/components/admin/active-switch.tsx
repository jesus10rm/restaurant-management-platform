"use client";

import { useId, useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";

export function ActiveSwitch({
  checked,
  onToggle,
  label,
}: {
  checked: boolean;
  onToggle: (active: boolean) => Promise<void | { error: string }>;
  label: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const labelId = useId();

  return (
    <div className="max-w-52">
    <label id={labelId} className="flex min-h-11 cursor-pointer items-center gap-3 px-2">
    <span className="sr-only">{label}</span>
    <Switch
      checked={checked}
      aria-labelledby={labelId}
      disabled={isPending}
      onCheckedChange={(next) => startTransition(async () => {
        setError(null); setSaved(false);
        try {
          const result = await onToggle(next);
          if (result?.error) setError(result.error);
          else setSaved(true);
        }
        catch { setError("No se pudo confirmar el cambio. Recarga y comprueba tu sesión."); }
      })}
    />
    <span aria-hidden="true" className="text-xs text-muted-foreground">{isPending ? "Guardando…" : checked ? "Activo" : "Oculto"}</span>
    </label>
    <span role="status" className="sr-only">{isPending ? "Guardando" : saved ? "Estado guardado" : ""}</span>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
