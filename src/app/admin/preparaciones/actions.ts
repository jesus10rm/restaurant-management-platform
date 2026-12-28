"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";
import { foodChanges, reviewDate } from "@/lib/food-review";
import { getMenuOwner, isMenuKind, setMenuMode } from "@/lib/menu-entries";
import { validationMessage } from "@/lib/validation-message";

function refreshMenus() {
  revalidatePath("/"); revalidatePath("/menus"); revalidatePath("/admin", "layout");
}

const entrySchema = z.object({
  name: z.string().trim().max(200),
  description: z.string().trim().max(2000).nullable(),
  section: z.string().trim().max(200),
  order: z.coerce.number().int(),
  source: z.enum(["local", "reference"]),
  menuItemId: z.string(),
});

export async function saveMenuEntry(_previous: unknown, form: FormData) {
  await requireAdmin();
  const kind = form.get("kind"), ownerId = form.get("ownerId"), id = form.get("id");
  if (!isMenuKind(kind) || typeof ownerId !== "string") return { error: "Menú inválido." };
  const parsed = entrySchema.safeParse({ name: form.get("name") ?? "", description: String(form.get("description") ?? "").trim() || null, section: form.get("section") ?? "", order: form.get("order") ?? 0, source: form.get("source"), menuItemId: form.get("menuItemId") ?? "" });
  if (!parsed.success) return { error: validationMessage(parsed.error) };
  const { source, section, ...fields } = parsed.data;
  const result = await prisma.$transaction(async tx => {
    const owner = await getMenuOwner(tx, kind, ownerId);
    if (!owner) return { error: "El menú ya no existe." };
    if (kind !== "group" && !owner.sections.some(option => option.id === section)) return { error: "Selecciona una sección del menú." };
    const existing = typeof id === "string" && id ? await tx.menuEntry.findFirst({ where: { ...owner.where, id }, include: { allergens: true } }) : null;
    if (id && (!existing || form.get("version") !== existing.updatedAt.toISOString())) return { error: "La preparación ha cambiado. Recarga la página antes de guardar." };
    const menuItem = source === "reference" ? await tx.menuItem.findUnique({ where: { id: fields.menuItemId } }) : null;
    if (source === "reference" && !menuItem) return { error: "Selecciona un plato de la carta." };
    if (source === "local" && !fields.name) return { error: "El nombre de la preparación es obligatorio." };
    const allergenIds = source === "local" ? [...new Set(form.getAll("allergens").map(String))] : [];
    const available = await tx.allergen.count({ where: { id: { in: allergenIds }, OR: [{ active: true }, { id: { in: existing?.allergens.map(a => a.allergenId) ?? [] } }] } });
    if (available !== allergenIds.length) return { error: "Selecciona alérgenos disponibles en el catálogo." };
    const food = {
      name: menuItem?.name ?? fields.name, description: menuItem ? null : fields.description,
      isVegetarian: !menuItem && form.get("isVegetarian") === "on",
      isVegan: !menuItem && form.get("isVegan") === "on",
      isGlutenFree: !menuItem && form.get("isGlutenFree") === "on",
      allergenIds,
    };
    const changes = existing ? foodChanges(existing, food) : { dietary: true, allergens: true };
    const now = new Date();
    // Detaching a reference never transfers or silently creates a confirmation.
    const canReview = !menuItem && !existing?.menuItemId;
    const data = {
      name: food.name, description: food.description, isVegetarian: food.isVegetarian, isVegan: food.isVegan, isGlutenFree: food.isGlutenFree,
      order: fields.order, section: kind === "special" ? "" : section,
      dailyMenuId: kind === "daily" ? ownerId : null,
      fixedMenuId: kind === "group" ? ownerId : null,
      specialSectionId: kind === "special" ? section : null,
      menuItemId: menuItem?.id ?? null,
      dietaryInfoReviewedAt: canReview ? reviewDate(existing?.dietaryInfoReviewedAt ?? null, changes.dietary, form.get("dietaryInfoReviewed") === "on", form.get("clearDietaryReview") === "on", now) : null,
      allergensReviewedAt: canReview ? reviewDate(existing?.allergensReviewedAt ?? null, changes.allergens, form.get("allergensReviewed") === "on", form.get("clearAllergenReview") === "on", now) : null,
    };
    const associations = allergenIds.map(allergenId => ({ allergenId }));
    if (existing) await tx.menuEntry.update({ where: { id: existing.id, updatedAt: existing.updatedAt }, data: { ...data, allergens: { deleteMany: {}, create: associations } } });
    else await tx.menuEntry.create({ data: { ...data, allergens: { create: associations } } });
    // Editing the preparations of a published structured menu requires republishing.
    if (owner.structuredEntries) await setMenuMode(tx, kind, ownerId, true);
    return { error: null, success: true };
  });
  if (!result.error) refreshMenus();
  return result;
}

export async function changeMenuMode(_previous: unknown, form: FormData) {
  await requireAdmin();
  const kind = form.get("kind"), ownerId = form.get("ownerId");
  if (!isMenuKind(kind) || typeof ownerId !== "string" || form.get("confirmMode") !== "on") return { error: "Confirma el cambio de contenido del menú." };
  const result = await prisma.$transaction(async tx => {
    const owner = await getMenuOwner(tx, kind, ownerId);
    if (!owner) return { error: "El menú ya no existe." };
    await setMenuMode(tx, kind, ownerId, form.get("structuredEntries") === "true");
    return { error: null, success: true };
  });
  if (!result.error) refreshMenus();
  return result;
}

export async function deleteMenuEntry(kind: string, ownerId: string, id: string) {
  await requireAdmin();
  if (!isMenuKind(kind)) return { error: "Menú inválido." };
  const result = await prisma.$transaction(async tx => {
    const owner = await getMenuOwner(tx, kind, ownerId);
    if (!owner) return { error: "El menú ya no existe." };
    const entry = await tx.menuEntry.findFirst({ where: { ...owner.where, id } });
    if (!entry) return { error: "La preparación ya no existe en este menú." };
    await tx.menuEntry.delete({ where: { id } });
    if (owner.structuredEntries) await setMenuMode(tx, kind, ownerId, true);
  });
  if (!result?.error) refreshMenus();
  return result;
}
