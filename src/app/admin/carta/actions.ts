"use server";

import { revalidatePath } from "next/cache";
import { optionalFormValue } from "@/lib/form-values";
import { z } from "zod";
import { validationMessage } from "@/lib/validation-message";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { uploadMenuImage, deleteMenuImage } from "@/lib/blob";
import { foodChanges, reviewDate } from "@/lib/food-review";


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
  revalidatePath("/carta");
  revalidatePath("/menus");
  revalidatePath("/admin/preparaciones", "layout");
  revalidatePath("/admin/carta");
  revalidatePath("/admin");
}

async function cleanUnusedImage(url: string | null | undefined) {
  if (url && !(await prisma.menuItem.count({ where: { imageUrl: url } }))) {
    await deleteMenuImage(url);
  }
}

const categorySchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  order: z.coerce.number().int().default(0),
});

export async function createCategory(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    order: formData.get("order"),
  });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const baseSlug = slugify(parsed.data.name);
  let slug = baseSlug;
  let attempt = 1;
  while (await prisma.menuCategory.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${attempt}`;
    attempt += 1;
  }

  await prisma.menuCategory.create({
    data: { name: parsed.data.name, order: parsed.data.order, slug },
  });
  revalidatePublicPages();
  return { error: null };
}

export async function updateCategory(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return { error: "Categoría inválida" };

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    order: formData.get("order"),
  });
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  await prisma.menuCategory.update({
    where: { id },
    data: { name: parsed.data.name, order: parsed.data.order },
  });
  revalidatePublicPages();
  return { error: null };
}

export async function toggleCategoryActive(id: string, active: boolean) {
  await requireAdmin();
  await prisma.menuCategory.update({ where: { id }, data: { active } });
  revalidatePublicPages();
}

export async function deleteCategory(id: string) {
  await requireAdmin();
  if (await prisma.menuEntry.count({ where: { menuItem: { categoryId: id } } })) return { error: "Hay platos de esta categoría usados en menús. Puedes ocultar la categoría o retirar primero sus referencias." };
  const images = await prisma.$transaction(async tx => {
    const items = await tx.menuItem.findMany({ where: { categoryId: id }, select: { imageUrl: true } });
    await tx.menuCategory.delete({ where: { id } });
    return [...new Set(items.map(item => item.imageUrl))];
  });
  for (const image of images) await cleanUnusedImage(image);
  revalidatePublicPages();
}

const emptyToNull = (value: unknown) =>
  value === "" || value === null ? null : value;

const itemSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  description: z.string().trim().nullable().optional(),
  price: z.coerce.number().min(0, "El precio debe ser positivo"),
  halfPrice: z.preprocess(emptyToNull, z.coerce.number().min(0).nullable().optional()),
  priceUnit: z.preprocess(emptyToNull, z.string().trim().nullable().optional()),
  categoryId: z.string().min(1, "Selecciona una categoría"),
  order: z.coerce.number().int().default(0),
  isVegetarian: z.coerce.boolean().default(false),
  isVegan: z.coerce.boolean().default(false),
  isGlutenFree: z.coerce.boolean().default(false),
  dietaryInfoReviewed: z.boolean(),
  allergenIds: z.array(z.string()),
  allergensReviewed: z.boolean(),
  isFeatured: z.coerce.boolean().default(false),
});

function readItemFormData(formData: FormData) {
  return {
    name: formData.get("name"),
    description: optionalFormValue(formData, "description"),
    price: formData.get("price"),
    halfPrice: optionalFormValue(formData, "halfPrice"),
    priceUnit: optionalFormValue(formData, "priceUnit"),
    categoryId: formData.get("categoryId"),
    order: formData.get("order") || 0,
    isVegetarian: formData.get("isVegetarian") === "on",
    isVegan: formData.get("isVegan") === "on",
    isGlutenFree: formData.get("isGlutenFree") === "on",
    dietaryInfoReviewed: formData.get("dietaryInfoReviewed") === "on",
    allergenIds: [...new Set(formData.getAll("allergens").map((value) => value.toString()))],
    allergensReviewed: formData.get("allergensReviewed") === "on",
    isFeatured: formData.get("isFeatured") === "on",
  };
}

async function resolveUploadedImageUrl(
  formData: FormData
): Promise<string | undefined> {
  const file = formData.get("imageFile");
  if (file instanceof File && file.size > 0) {
    return uploadMenuImage(file);
  }
  return undefined;
}

export async function createItem(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = itemSchema.safeParse(readItemFormData(formData));
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const availableAllergens = await prisma.allergen.count({
    where: { id: { in: parsed.data.allergenIds }, active: true },
  });
  if (availableAllergens !== new Set(parsed.data.allergenIds).size) {
    return { error: "Selecciona alérgenos disponibles en el catálogo." };
  }

  const {
    allergenIds,
    allergensReviewed,
    dietaryInfoReviewed,
    ...itemData
  } = parsed.data;

  let imageUrl: string | undefined;
  try {
    imageUrl = await resolveUploadedImageUrl(formData);
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Error al subir la imagen",
    };
  }

  try {
    await prisma.menuItem.create({
    data: {
      ...itemData,
      imageUrl,
      dietaryInfoReviewedAt: dietaryInfoReviewed ? new Date() : null,
      allergensReviewedAt: allergensReviewed ? new Date() : null,
      allergens: {
        create: allergenIds.map((allergenId) => ({
          allergen: { connect: { id: allergenId } },
        })),
      },
    },
    });
  } catch (error) {
    await cleanUnusedImage(imageUrl);
    throw error;
  }
  revalidatePublicPages();
  return { error: null };
}

export async function updateItem(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string") return { error: "Plato inválido" };

  const parsed = itemSchema.safeParse(readItemFormData(formData));
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const existing = await prisma.menuItem.findUnique({ where: { id }, include: { allergens: true } });
  if (!existing) return { error: "El plato ya no existe. Recarga la carta." };
  if (formData.get("version") !== existing.updatedAt.toISOString()) {
    return { error: "El plato ha cambiado. Recarga la página para revisar la versión actual antes de guardar." };
  }
  const availableAllergens = await prisma.allergen.count({
    where: { id: { in: parsed.data.allergenIds }, OR: [{ active: true }, { id: { in: existing.allergens.map(a => a.allergenId) } }] },
  });
  if (availableAllergens !== new Set(parsed.data.allergenIds).size) {
    return { error: "Selecciona alérgenos disponibles en el catálogo." };
  }

  const {
    allergenIds,
    allergensReviewed,
    dietaryInfoReviewed,
    ...itemData
  } = parsed.data;

  const file = formData.get("imageFile");
  const isNewFile = file instanceof File && file.size > 0;

  let imageUrl: string | undefined;
  try {
    imageUrl = isNewFile ? await uploadMenuImage(file) : undefined;
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Error al subir la imagen",
    };
  }

  const changed = foodChanges(existing, parsed.data);
  const now = new Date();
  try {
    await prisma.menuItem.update({
    where: { id, updatedAt: existing.updatedAt },
    data: {
      ...itemData,
      imageUrl: imageUrl ?? (formData.get("removeImage") === "on" ? null : undefined),
      dietaryInfoReviewedAt: reviewDate(existing.dietaryInfoReviewedAt, changed.dietary, dietaryInfoReviewed, formData.get("clearDietaryReview") === "on", now),
      allergensReviewedAt: reviewDate(existing.allergensReviewedAt, changed.allergens, allergensReviewed, formData.get("clearAllergenReview") === "on", now),
      allergens: {
        deleteMany: {},
        create: allergenIds.map((allergenId) => ({
          allergen: { connect: { id: allergenId } },
        })),
      },
    },
    });
  } catch (error) {
    await cleanUnusedImage(imageUrl);
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return { error: "El plato ha cambiado. Recarga la página para revisar la versión actual antes de guardar." };
    }
    throw error;
  }
  if (imageUrl || formData.get("removeImage") === "on") await cleanUnusedImage(existing.imageUrl);

  revalidatePublicPages();
  return { error: null };
}

export async function toggleItemActive(id: string, active: boolean) {
  await requireAdmin();
  await prisma.menuItem.update({ where: { id }, data: { active } });
  revalidatePublicPages();
}

export async function deleteItem(id: string) {
  await requireAdmin();
  if (await prisma.menuEntry.count({ where: { menuItemId: id } })) return { error: "Este plato se utiliza en menús. Puedes ocultarlo o retirar primero sus referencias antes de eliminarlo." };
  const item = await prisma.menuItem.delete({ where: { id } });
  await cleanUnusedImage(item.imageUrl);
  revalidatePublicPages();
}
