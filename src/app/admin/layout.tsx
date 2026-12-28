import { requireAdminPage } from "@/lib/admin-auth";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/logo";
import { auth, signOut } from "@/auth";
import { AdminNavLinks } from "./nav-links";
import { AdminMobileNav } from "./admin-mobile-nav";

async function LogoutForm() {
  async function logout() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }

  return (
    <form action={logout}>
      <Button
        type="submit"
        variant="ghost"
        className="w-full justify-start gap-3"
      >
        <LogOut className="size-4" />
        Cerrar sesión
      </Button>
    </form>
  );
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();
  const session = await auth();

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <a href="#contenido-admin" className="sr-only fixed left-4 top-2 z-50 rounded-md bg-background p-3 text-primary focus:not-sr-only">Saltar al contenido</a>
      <AdminMobileNav
        userEmail={session?.user?.email}
        logoutForm={<LogoutForm />}
      />
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-secondary/30 lg:flex">
        <div className="px-6 py-6">
          <Link href="/admin" className="inline-block">
            <Logo className="h-8 w-auto" />
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">
            Panel de administración
          </p>
        </div>

        <nav aria-label="Navegación del panel" className="flex-1 space-y-1 px-3">
          <AdminNavLinks />
        </nav>

        <div className="border-t border-border px-3 py-4">
          <p className="truncate px-3 pb-2 text-xs text-muted-foreground">
            {session?.user?.email}
          </p>
          <LogoutForm />
        </div>
      </aside>

      <main id="contenido-admin" tabIndex={-1} className="min-w-0 flex-1 bg-background px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
