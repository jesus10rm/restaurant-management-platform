"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validationMessage } from "@/lib/validation-message";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { isValidServiceDate } from "@/lib/service-date";
import { dailyMenuPublicationError } from "@/lib/menu-policy";
import { optionalFormValue } from "@/lib/form-values";
import { structuredDailyPublicationError } from "@/lib/menu-entries";


function revalidatePublicPages() {
  revalidatePath("/");
  revalidatePath("/menus");
  revalidatePath("/admin/menu-del-dia");
  revalidatePath("/admin");
}

const dailyMenuSchema = z.object({
  serviceDate: z.string().refine(isValidServiceDate, "Selecciona una fecha válida"),
  published: z.boolean(),
  price: z.coerce.number().min(0, "El precio debe ser positivo"),
  riceSupplement: z.coerce.number().min(0, "El suplemento debe ser positivo"),
  conditionsText: z.string().trim().max(3000).nullable().optional(),
});

export async function duplicateDailyMenu(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const sourceId = formData.get("sourceId");
  const serviceDate = formData.get("targetDate");
  if (typeof sourceId !== "string" || typeof serviceDate !== "string" || !isValidServiceDate(serviceDate)) return { error: "Selecciona un menú y una fecha válida." };
  try {
    const result = await prisma.$transaction(async tx => {
      const source = await tx.dailyMenu.findUnique({ where: { id: sourceId }, include: { entries: { include: { allergens: true } } } });
      if (!source) return { error: "El menú original ya no existe." };
      if (await tx.dailyMenu.findUnique({ where: { serviceDate } })) return { error: "Ya existe un menú para esa fecha. Elige otra fecha para la copia." };
      await tx.dailyMenu.create({ data: {
        serviceDate, published: false, price: source.price, riceSupplement: source.riceSupplement,
        startersText: source.startersText, mainsText: source.mainsText, ricesText: source.ricesText,
        conditionsText: source.conditionsText, structuredEntries: source.structuredEntries,
        entries: { create: source.structuredEntries ? source.entries.map(entry => ({
          name: entry.name, description: entry.description, section: entry.section, order: entry.order,
          menuItemId: entry.menuItemId, isVegetarian: entry.isVegetarian, isVegan: entry.isVegan, isGlutenFree: entry.isGlutenFree,
          // Local copies need their own conscious review; references read the original dish.
          dietaryInfoReviewedAt: null, allergensReviewedAt: null,
          allergens: { create: entry.menuItemId ? [] : entry.allergens.map(a => ({ allergenId: a.allergenId })) },
        })) : [] },
      } });
      return { error: null };
    });
    if (result.error) return result;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") return { error: "Ya existe un menú para esa fecha. Elige otra fecha para la copia." };
    throw error;
  }
  revalidatePublicPages();
  return { error: null, success: true };
}

export async function updateDailyMenu(_prevState: unknown, formData: FormData) {
  await requireAdmin();

  const parsed = dailyMenuSchema.safeParse({
    serviceDate: formData.get("serviceDate"),
    published: formData.get("published") === "on",
    price: formData.get("price"),
    riceSupplement: formData.get("riceSupplement"),
    conditionsText: optionalFormValue(formData, "conditionsText"),
  });

  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const readList = (name: string) =>
    formData
      .getAll(name)
      .map((value) => value.toString().trim())
      .filter(Boolean);

  const data = {
    ...parsed.data,
    startersText: readList("starters").join("\n"),
    mainsText: readList("mains").join("\n"),
    ricesText: readList("rices").join("\n"),
  };

  const id = formData.get("id");
  const result = await prisma.$transaction(async tx => {
  if (typeof id === "string" && id) {
    const existing = await tx.dailyMenu.findUnique({ where: { id }, include: { entries: true } });
    if (!existing) return { error: "El menú ya no existe." };
    const publicationError = existing.structuredEntries ? (data.published ? structuredDailyPublicationError(existing.entries) : null) : dailyMenuPublicationError(data);
    if (publicationError) return { error: publicationError };
    const duplicate = await tx.dailyMenu.findUnique({
      where: { serviceDate: parsed.data.serviceDate },
      select: { id: true },
    });
    if (duplicate && duplicate.id !== id) {
      return { error: "Ya existe un menú para esa fecha." };
    }

    await tx.dailyMenu.update({ where: { id }, data: existing.structuredEntries ? parsed.data : data });
  } else {
    const publicationError = dailyMenuPublicationError(data);
    if (publicationError) return { error: publicationError };
    const existingForDate = await tx.dailyMenu.findUnique({
      where: { serviceDate: parsed.data.serviceDate },
      select: { id: true },
    });
    if (existingForDate) {
      return { error: "Ya existe un menú para esa fecha. Ábrelo desde la lista para editarlo." };
    }

    await tx.dailyMenu.create({ data });
  }
  return { error: null };
  });
  if (result.error) return result;

  revalidatePublicPages();
  return { error: null, success: true };
}
