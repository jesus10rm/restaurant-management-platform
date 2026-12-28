"use client";

import { useState, useTransition } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  action,
  confirmMessage,
}: {
  action: () => Promise<void | { error: string }>;
  confirmMessage: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="max-w-52">
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={confirmMessage}
      disabled={isPending}
      aria-busy={isPending}
      onClick={() => {
        if (!window.confirm(confirmMessage)) return;
        startTransition(async () => {
          setError(null);
          try {
            const result = await action();
            if (result?.error) setError(result.error);
            else toast.success("Elemento eliminado");
          } catch {
            setError("No se pudo confirmar la eliminación. Recarga y comprueba tu sesión.");
          }
        });
      }}
    >
      {isPending ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4 text-destructive" />}
    </Button>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
