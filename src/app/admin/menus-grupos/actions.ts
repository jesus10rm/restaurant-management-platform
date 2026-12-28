"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validationMessage } from "@/lib/validation-message";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";


function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function revalidatePublicPages() {
  revalidatePath("/");
  revalidatePath("/menus");
  revalidatePath("/admin/menus-grupos");
}

const fixedMenuSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  price: z.coerce.number().min(0, "El precio debe ser positivo"),
  minDiners: z.coerce.number().int().min(1, "El mínimo de personas debe ser al menos 1"),
  description: z.string().trim().min(1, "La descripción es obligatoria"),
  order: z.coerce.number().int().default(0),
});

function readFixedMenuFormData(formData: FormData) {
  return {
    name: formData.get("name"),
    price: formData.get("price"),
    minDiners: formData.get("minDiners"),
    description: formData.get("description"),
    order: formData.get("order") || 0,
  };
}

export async function createFixedMenu(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = fixedMenuSchema.safeParse(readFixedMenuFormData(formData));
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let attempt = 1;
  while (await prisma.fixedMenu.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${attempt}`;
    attempt += 1;
  }

  await prisma.fixedMenu.create({ data: { ...parsed.data, slug } });
  revalidatePublicPages();
  return { error: null };
}

export async function updateFixedMenu(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return { error: "Menú inválido" };

  const parsed = fixedMenuSchema.safeParse(readFixedMenuFormData(formData));
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  await prisma.fixedMenu.update({ where: { id }, data: parsed.data });
  revalidatePublicPages();
  return { error: null };
}

export async function toggleFixedMenuActive(id: string, active: boolean) {
  await requireAdmin();
  const result = await prisma.$transaction(async tx => {
    const menu = await tx.fixedMenu.findUnique({ where: { id }, include: { entries: true } });
    if (!menu) return { error: "El menú ya no existe." };
    if (active && menu.structuredEntries && !menu.entries.length) return { error: "Añade al menos una preparación antes de publicar." };
    await tx.fixedMenu.update({ where: { id }, data: { active } });
  });
  if (result?.error) return result;
  revalidatePublicPages();
}

export async function deleteFixedMenu(id: string) {
  await requireAdmin();
  await prisma.fixedMenu.delete({ where: { id } });
  revalidatePublicPages();
}

export async function updateEntradasMenu(_prevState: unknown, formData: FormData) {
  await requireAdmin();

  const nombres = formData
    .getAll("items")
    .map((value) => value.toString().trim())
    .filter(Boolean);

  await prisma.$transaction([
    prisma.entradaMenu.deleteMany({}),
    prisma.entradaMenu.createMany({
      data: nombres.map((nombre, index) => ({ nombre, orden: index })),
    }),
  ]);

  revalidatePublicPages();
  return { error: null, success: true };
}
