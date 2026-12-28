"use client";

import { useEffect, useTransition } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  useEffect(() => {
    console.error("Error de página", error);
  }, [error]);

  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <h1 className="font-heading text-3xl italic text-foreground">
        No se pudo cargar esta página
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Ha ocurrido un error inesperado. Puedes volver a intentarlo o regresar
        al inicio.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted-foreground">
          Referencia: {error.digest}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button onClick={() => startTransition(retry)} disabled={isPending} aria-busy={isPending}>
          <RefreshCw className="size-4" aria-hidden="true" />
          {isPending ? "Reintentando…" : "Reintentar"}
        </Button>
        <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
          Volver al inicio
        </Button>
      </div>
    </main>
  );
}
