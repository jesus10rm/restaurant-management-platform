import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdminPage } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { entryInclude, getMenuOwner, isMenuKind } from "@/lib/menu-entries";
import { PreparationList } from "@/components/site/preparation-list";
import { Badge } from "@/components/ui/badge";
import { DeleteButton } from "@/components/admin/delete-button";
import { EntryDialog } from "../../entry-dialog";
import { MenuModeForm } from "../../mode-form";
import { deleteMenuEntry } from "../../actions";

export const metadata = { title: "Preparaciones del menú" };

export default async function MenuPreparationsPage({ params }: { params: Promise<{ kind: string; id: string }> }) {
  await requireAdminPage();
  const { kind, id } = await params;
  if (!isMenuKind(kind)) notFound();
  const owner = await getMenuOwner(prisma, kind, id);
  if (!owner) notFound();
  const [entries, dishes, allergens] = await Promise.all([
    prisma.menuEntry.findMany({ where: owner.where, include: entryInclude, orderBy: [{ order: "asc" }, { id: "asc" }] }),
    prisma.menuItem.findMany({ orderBy: [{ category: { order: "asc" } }, { order: "asc" }], select: { id: true, name: true, description: true, price: true, active: true, category: { select: { name: true, active: true } } } }),
    prisma.allergen.findMany({ where: { active: true }, orderBy: { order: "asc" }, select: { id: true, name: true } }),
  ]);
  const props = { kind, ownerId: id, sections: owner.sections, dishes, allergens };
  return <div className="space-y-6">
    <Link href={owner.href} className="inline-flex min-h-11 items-center text-sm underline">Volver al menú y su publicación</Link>
    <h1 className="font-heading text-3xl italic">Preparaciones · {owner.label}</h1>
    <Badge variant="outline">{owner.status}</Badge>
    <MenuModeForm kind={kind} ownerId={id} structured={owner.structuredEntries} />
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-heading text-xl">Lista de preparaciones</h2>{kind !== "special" || owner.sections.length ? <EntryDialog {...props} /> : <p>Crea primero una sección desde el menú.</p>}</div>
    {!entries.length && <p className="text-muted-foreground">Todavía no has añadido preparaciones. El contenido anterior se conserva en el menú.</p>}
    {entries.map(entry => <section key={entry.id} aria-label={entry.menuItem?.name ?? entry.name} className="space-y-3 rounded-md border border-border p-4">
      <p className="text-xs text-muted-foreground">{kind === "special" ? owner.sections.find(section => section.id === entry.specialSectionId)?.name : owner.sections.find(section => section.id === entry.section)?.name ?? entry.section} · {entry.menuItemId ? "Información alimentaria de la carta" : "Preparación propia de este menú"}</p>
      <PreparationList entries={[entry]} />
      <div className="flex flex-wrap items-center gap-3"><EntryDialog {...props} entry={entry} /><DeleteButton confirmMessage={`¿Eliminar la preparación "${entry.menuItem?.name ?? entry.name}" de este menú? El plato de carta se conserva.`} action={deleteMenuEntry.bind(null, kind, id, entry.id)} /></div>
    </section>)}
    {entries.length > 0 && <p className="text-sm text-muted-foreground">La información anterior es una vista previa por preparación. No confirma características del menú completo. {owner.structuredEntries ? "Vuelve al menú para revisar su publicación." : "Para mostrar esta lista, confirma arriba el cambio de contenido y después publica el menú."}</p>}
  </div>;
}
