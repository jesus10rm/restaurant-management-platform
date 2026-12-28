"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { validationMessage } from "@/lib/validation-message";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { optionalFormValue } from "@/lib/form-values";
import { parseOpeningHours } from "@/lib/opening-hours-validation";
import { isValidTimeZone } from "@/lib/service-date";


function revalidatePublicPages() {
  revalidatePath("/", "layout");
  revalidatePath("/contacto");
  revalidatePath("/menus");
  revalidatePath("/admin");
  revalidatePath("/admin/ajustes");
}

const infoSchema = z.object({
  name: z.string().trim().min(1, "El nombre es obligatorio"),
  tagline: z.string().trim().nullable().optional(),
  description: z.string().trim().nullable().optional(),
  allergenNotice: z.string().trim().max(3000).nullable().optional(),
  address: z.string().trim().min(1, "La dirección es obligatoria"),
  phone: z.string().trim().min(1, "El teléfono es obligatorio"),
  email: z.string().trim().email("Email inválido"),
  instagram: z.string().trim().nullable().optional(),
  facebook: z.string().trim().nullable().optional(),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  timeZone: z.string().trim().refine(isValidTimeZone, "Introduce una zona horaria válida, como Europe/Madrid o Atlantic/Canary."),
});

export async function updateRestaurantInfo(
  _prevState: unknown,
  formData: FormData
) {
  await requireAdmin();

  const parsed = infoSchema.safeParse({
    name: formData.get("name"),
    tagline: optionalFormValue(formData, "tagline"),
    description: optionalFormValue(formData, "description"),
    allergenNotice: optionalFormValue(formData, "allergenNotice"),
    address: formData.get("address"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    instagram: optionalFormValue(formData, "instagram"),
    facebook: optionalFormValue(formData, "facebook"),
    latitude: optionalFormValue(formData, "latitude"),
    longitude: optionalFormValue(formData, "longitude"),
    timeZone: formData.get("timeZone"),
  });

  if (!parsed.success) {
    return { error: validationMessage(parsed.error) };
  }

  const existing = await prisma.restaurantInfo.findFirst();
  if (existing) {
    await prisma.restaurantInfo.update({
      where: { id: existing.id },
      data: parsed.data,
    });
  } else {
    await prisma.restaurantInfo.create({ data: parsed.data });
  }

  revalidatePublicPages();
  return { error: null, success: true };
}

export async function updateOpeningHours(
  _prevState: unknown,
  formData: FormData
) {
  await requireAdmin();

  const parsed = parseOpeningHours(formData);
  if (parsed.error !== null) return { error: parsed.error, success: false };
  const rows = parsed.rows;

  await prisma.$transaction([
    prisma.openingHour.deleteMany(),
    ...rows.map((row) => prisma.openingHour.create({ data: row })),
  ]);

  revalidatePublicPages();
  return { error: null, success: true };
}
