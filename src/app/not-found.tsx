import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-medium text-primary">Error 404</p>
      <h1 className="mt-2 font-heading text-3xl italic text-foreground">
        No encontramos esta página
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Es posible que el enlace haya cambiado o que la página ya no exista.
      </p>
      <Button className="mt-6" nativeButton={false} render={<Link href="/" />}>
        Volver al inicio
      </Button>
    </main>
  );
}