import type { Metadata } from "next";
import { getMenuCategoriesWithItems, getRestaurantInfo } from "@/lib/restaurant";
import { AllergenNotice } from "@/components/site/preparation-list";
import { MenuExplorer } from "@/components/site/menu-explorer";

export const metadata: Metadata = {
  title: "Carta",
};

export default async function CartaPage() {
  const [categories, info] = await Promise.all([getMenuCategoriesWithItems(), getRestaurantInfo()]);

  return (
    <div className="px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="font-heading text-4xl italic text-foreground">
          Nuestra carta
        </h1>
        <p className="mt-3 text-muted-foreground">
          Cocina de mercado elaborada a diario con producto fresco de
          proximidad.
        </p>
      </div>

      <AllergenNotice text={info?.allergenNotice} />
      <div className="mx-auto mt-12 max-w-4xl">
        {categories.length > 0 ? (
          <MenuExplorer categories={categories} />
        ) : (
          <p className="text-center text-muted-foreground">
            La carta se está actualizando. Vuelve pronto.
          </p>
        )}
      </div>
    </div>
  );
}
