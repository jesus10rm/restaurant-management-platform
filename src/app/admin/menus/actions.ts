"use server";

import { revalidatePath } from "next/cache";
import { optionalFormValue } from "@/lib/form-values";
import { z } from "zod";
import { validationMessage } from "@/lib/validation-message";
import { requireAdmin } from "@/lib/admin-auth";
import { specialMenuIsComplete } from "@/lib/menu-policy";
import { prisma } from "@/lib/prisma";
import { validityError } from "@/lib/special-menu-validity";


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
  revalidatePath("/admin/menus", "layout");
}

const menuEspecialSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
  precio: z.coerce.number().min(0, "El precio debe ser positivo"),
  tipo: z.string().trim().nullable().optional(),
  orden: z.coerce.number().int().default(0),
  startsOn: z.string().nullable().optional(),
  endsOn: z.string().nullable().optional(),
}).superRefine((menu, context) => {
  const error = validityError(menu.startsOn, menu.endsOn);
  if (error) context.addIssue({ code: "custom", path: ["startsOn"], message: error });
});

export async function createMenuEspecial(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = menuEspecialSchema.safeParse({
    nombre: formData.get("nombre"),
    precio: formData.get("precio"),
    tipo: optionalFormValue(formData, "tipo"),
    orden: formData.get("orden"),
    startsOn: optionalFormValue(formData, "startsOn"),
    endsOn: optionalFormValue(formData, "endsOn"),
  });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const baseSlug = slugify(parsed.data.nombre);
  let slug = baseSlug;
  let attempt = 1;
  while (await prisma.menuEspecial.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${attempt}`;
    attempt += 1;
  }

  await prisma.menuEspecial.create({
    data: { ...parsed.data, slug, tipo: parsed.data.tipo ?? null, activo: false },
  });
  revalidatePublicPages();
  return { error: null };
}

export async function updateMenuEspecial(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return { error: "Menú inválido" };

  const parsed = menuEspecialSchema.safeParse({
    nombre: formData.get("nombre"),
    precio: formData.get("precio"),
    tipo: optionalFormValue(formData, "tipo"),
    orden: formData.get("orden"),
    startsOn: optionalFormValue(formData, "startsOn"),
    endsOn: optionalFormValue(formData, "endsOn"),
  });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const existing = await prisma.menuEspecial.findUnique({ where: { id } });
  if (!existing) return { error: "El menú ya no existe." };
  const dateError = validityError(parsed.data.startsOn === undefined ? existing.startsOn : parsed.data.startsOn, parsed.data.endsOn === undefined ? existing.endsOn : parsed.data.endsOn);
  if (dateError) return { error: dateError };

  await prisma.menuEspecial.update({
    where: { id },
    data: parsed.data,
  });
  revalidatePublicPages();
  return { error: null };
}

export async function toggleMenuEspecialActive(id: string, activo: boolean) {
  await requireAdmin();
  const result = await prisma.$transaction(async tx => {
    const menu = await tx.menuEspecial.findUnique({ where: { id }, include: { secciones: { include: { items: true, entries: true } } } });
    if (!menu) return { error: "Este menú ya no existe. Recarga la lista." };
    if (activo && !specialMenuIsComplete(menu)) return { error: "Completa todas las secciones con al menos un plato antes de publicar." };
    await tx.menuEspecial.update({ where: { id }, data: { activo } });
  });
  if (result?.error) return result;
  revalidatePublicPages();
}

export async function deleteMenuEspecial(id: string) {
  await requireAdmin();
  await prisma.menuEspecial.delete({ where: { id } });
  revalidatePublicPages();
}

const seccionSchema = z.object({
  nombre: z.string().trim().min(1, "El nombre es obligatorio"),
  orden: z.coerce.number().int().default(0),
  menuEspecialId: z.string().min(1),
});

export async function createSeccion(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = seccionSchema.safeParse({
    nombre: formData.get("nombre"),
    orden: formData.get("orden"),
    menuEspecialId: formData.get("menuEspecialId"),
  });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  await prisma.$transaction([
    prisma.menuEspecialSeccion.create({ data: parsed.data }),
    prisma.menuEspecial.update({ where: { id: parsed.data.menuEspecialId }, data: { activo: false } }),
  ]);
  revalidatePublicPages();
  return { error: null };
}

export async function updateSeccion(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return { error: "Sección inválida" };

  const parsed = z
    .object({
      nombre: z.string().trim().min(1, "El nombre es obligatorio"),
      orden: z.coerce.number().int().default(0),
    })
    .safeParse({
      nombre: formData.get("nombre"),
      orden: formData.get("orden"),
    });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  await prisma.menuEspecialSeccion.update({ where: { id }, data: parsed.data });
  revalidatePublicPages();
  return { error: null };
}

export async function deleteSeccion(id: string) {
  await requireAdmin();
  await prisma.$transaction(async tx => {
    const section = await tx.menuEspecialSeccion.delete({ where: { id } });
    const menu = await tx.menuEspecial.findUniqueOrThrow({ where: { id: section.menuEspecialId }, include: { secciones: { include: { items: true, entries: true } } } });
    if (!specialMenuIsComplete(menu)) await tx.menuEspecial.update({ where: { id: menu.id }, data: { activo: false } });
  });
  revalidatePublicPages();
}

export async function updateSeccionItems(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const seccionId = formData.get("seccionId");
  if (typeof seccionId !== "string") return { error: "Sección inválida" };

  const nombres = formData
    .getAll("items")
    .map((value) => value.toString().trim())
    .filter(Boolean);

  await prisma.$transaction([
    ...(nombres.length === 0 ? [prisma.menuEspecial.updateMany({ where: { secciones: { some: { id: seccionId } } }, data: { activo: false } })] : []),
    prisma.menuEspecialItem.deleteMany({ where: { seccionId } }),
    prisma.menuEspecialItem.createMany({
      data: nombres.map((nombre, index) => ({
        nombre,
        orden: index,
        seccionId,
      })),
    }),
  ]);

  revalidatePublicPages();
  return { error: null, success: true };
}
