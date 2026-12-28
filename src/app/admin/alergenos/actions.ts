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

function revalidateAllergenViews() {
  revalidatePath("/");
  revalidatePath("/carta");
  revalidatePath("/menus");
  revalidatePath("/admin/preparaciones", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/alergenos");
  revalidatePath("/admin/carta");
}

const allergenSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  order: z.coerce.number().int().default(0),
});

function readFormData(formData: FormData) {
  return allergenSchema.safeParse({
    name: formData.get("name"),
    order: formData.get("order"),
  });
}

export async function createAllergen(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const parsed = readFormData(formData);
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const baseSlug = slugify(parsed.data.name);
  if (!baseSlug) return { error: "El nombre debe incluir letras o números." };

  let slug = baseSlug;
  let attempt = 1;
  while (await prisma.allergen.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${attempt}`;
    attempt += 1;
  }

  await prisma.allergen.create({
    data: { ...parsed.data, slug, active: true },
  });
  revalidateAllergenViews();
  return { error: null };
}

export async function updateAllergen(_prevState: unknown, formData: FormData) {
  await requireAdmin();
  const id = formData.get("id");
  if (typeof id !== "string" || !id) return { error: "Alérgeno inválido" };

  const parsed = readFormData(formData);
  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const slug = slugify(parsed.data.name);
  if (!slug) return { error: "El nombre debe incluir letras o números." };
  const duplicate = await prisma.allergen.findFirst({
    where: { slug, NOT: { id } },
    select: { id: true },
  });
  if (duplicate) return { error: "Ya existe un alérgeno con ese nombre." };

  await prisma.$transaction(async tx => {
    const existing = await tx.allergen.findUniqueOrThrow({ where: { id } });
    if (existing.name !== parsed.data.name) {
      await tx.menuItem.updateMany({ where: { allergens: { some: { allergenId: id } } }, data: { allergensReviewedAt: null } });
      await tx.menuEntry.updateMany({ where: { allergens: { some: { allergenId: id } } }, data: { allergensReviewedAt: null } });
    }
    await tx.allergen.update({ where: { id }, data: { ...parsed.data, slug } });
  });
  revalidateAllergenViews();
  return { error: null };
}

export async function toggleAllergenActive(id: string, active: boolean) {
  await requireAdmin();
  if (!active) {
    const usageCount = await prisma.menuItemAllergen.count({
      where: { allergenId: id },
    });
    const entryUsageCount = await prisma.menuEntryAllergen.count({ where: { allergenId: id } });
    if (usageCount + entryUsageCount > 0) {
      return { error: "Retira este alérgeno de los platos y preparaciones de menú antes de desactivarlo." };
    }
  }

  await prisma.allergen.update({ where: { id }, data: { active } });
  revalidateAllergenViews();
}

export async function deleteAllergen(id: string) {
  await requireAdmin();
  const usageCount = await prisma.menuItemAllergen.count({
    where: { allergenId: id },
  });
  const entryUsageCount = await prisma.menuEntryAllergen.count({ where: { allergenId: id } });
  if (usageCount + entryUsageCount > 0) {
    return { error: "Retira este alérgeno de los platos y preparaciones de menú antes de eliminarlo." };
  }

  await prisma.allergen.delete({ where: { id } });
  revalidateAllergenViews();
}
