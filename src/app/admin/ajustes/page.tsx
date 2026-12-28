import { requireAdminPage } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { getCoverManagerUrl } from "@/lib/covermanager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { getRestaurantInfo, getOpeningHoursByDay } from "@/lib/restaurant";
import { InfoForm } from "./info-form";
import { HoursForm } from "./hours-form";

export const metadata: Metadata = {
  title: "Ajustes",
};

export default async function AdminAjustesPage() {
  await requireAdminPage();
  const [info, hoursByDay] = await Promise.all([
    getRestaurantInfo(),
    getOpeningHoursByDay(),
  ]);
  const reservationsUrl = getCoverManagerUrl();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl italic text-foreground">
          Ajustes
        </h1>
        <p className="mt-1 text-muted-foreground">
          Datos del restaurante, horarios, alérgenos y reservas online.
        </p>
      </div>

      <Tabs defaultValue="info">
        <TabsList>
          <TabsTrigger value="info">Datos del restaurante</TabsTrigger>
          <TabsTrigger value="horario">Horario</TabsTrigger>
        </TabsList>
        <TabsContent value="info">
          <Card>
            <CardContent>
              <InfoForm info={info} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="horario">
          <Card>
            <CardContent>
              <HoursForm hoursByDay={hoursByDay} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <section id="alergenos" aria-labelledby="allergens-settings-title" className="space-y-2 rounded-md border border-border p-4">
        <h2 id="allergens-settings-title" className="font-heading text-xl">Alérgenos</h2>
        <p className="text-sm text-muted-foreground">Gestiona la lista de alérgenos. La revisión de cada plato se hace en Carta o en las preparaciones del menú; el aviso general se edita en Datos del restaurante.</p>
        <Link href="/admin/alergenos" className="inline-flex min-h-11 items-center text-sm font-medium underline">Gestionar alérgenos</Link>
      </section>
      <section id="covermanager" aria-labelledby="covermanager-title" className="space-y-2 rounded-md border border-border p-4">
        <h2 id="covermanager-title" className="font-heading text-xl">Reservas online · CoverManager</h2>
        <p className="text-sm">{reservationsUrl ? "Reservas online activadas." : "Reservas online sin configurar. La web ofrece el teléfono del restaurante o la página de contacto."}</p>
        <p className="text-sm text-muted-foreground">Para activar o cambiar el enlace, facilita tu página de reservas de CoverManager a la persona que mantiene la web.</p>
        {reservationsUrl && <a href={reservationsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-medium underline">Comprobar página de reservas (abre otra pestaña)</a>}
      </section>
    </div>
  );
}
