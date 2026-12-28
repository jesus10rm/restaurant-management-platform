-- Preserve existing menu content and publication state; old menus have no
-- known service date and therefore won't match today's public menu query.
-- SQLite cannot change a column default in place. Copy every existing field,
-- retaining the old publication value while defaulting NEW records to draft.
CREATE TABLE "new_DailyMenu" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "serviceDate" TEXT,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "price" REAL NOT NULL DEFAULT 12.95,
  "riceSupplement" REAL NOT NULL DEFAULT 3,
  "startersText" TEXT NOT NULL DEFAULT '',
  "mainsText" TEXT NOT NULL DEFAULT '',
  "ricesText" TEXT NOT NULL DEFAULT '',
  "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_DailyMenu"
  ("id", "published", "price", "riceSupplement", "startersText", "mainsText", "ricesText", "updatedAt")
SELECT "id", "active", "price", "riceSupplement", "startersText", "mainsText", "ricesText", "updatedAt"
FROM "DailyMenu";
DROP TABLE "DailyMenu";
ALTER TABLE "new_DailyMenu" RENAME TO "DailyMenu";
CREATE UNIQUE INDEX "DailyMenu_serviceDate_key" ON "DailyMenu"("serviceDate");

ALTER TABLE "RestaurantInfo"
ADD COLUMN "timeZone" TEXT NOT NULL DEFAULT 'Europe/Madrid';

ALTER TABLE "MenuItem" ADD COLUMN "dietaryInfoReviewedAt" DATETIME;
ALTER TABLE "MenuItem" ADD COLUMN "allergensReviewedAt" DATETIME;

CREATE TABLE "Allergen" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "MenuItemAllergen" (
  "menuItemId" TEXT NOT NULL,
  "allergenId" TEXT NOT NULL,
  CONSTRAINT "MenuItemAllergen_menuItemId_fkey"
    FOREIGN KEY ("menuItemId") REFERENCES "MenuItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MenuItemAllergen_allergenId_fkey"
    FOREIGN KEY ("allergenId") REFERENCES "Allergen" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  PRIMARY KEY ("menuItemId", "allergenId")
);

CREATE UNIQUE INDEX "Allergen_name_key" ON "Allergen"("name");
CREATE UNIQUE INDEX "Allergen_slug_key" ON "Allergen"("slug");
CREATE INDEX "MenuItemAllergen_allergenId_idx" ON "MenuItemAllergen"("allergenId");

-- Reference catalogue only. No existing dish is associated with any allergen.
INSERT INTO "Allergen" ("id", "name", "slug", "order", "updatedAt") VALUES
  ('allergen-gluten', 'Cereales con gluten', 'cereales-con-gluten', 0, CURRENT_TIMESTAMP),
  ('allergen-crustaceans', 'Crustáceos', 'crustaceos', 1, CURRENT_TIMESTAMP),
  ('allergen-eggs', 'Huevos', 'huevos', 2, CURRENT_TIMESTAMP),
  ('allergen-fish', 'Pescado', 'pescado', 3, CURRENT_TIMESTAMP),
  ('allergen-peanuts', 'Cacahuetes', 'cacahuetes', 4, CURRENT_TIMESTAMP),
  ('allergen-soy', 'Soja', 'soja', 5, CURRENT_TIMESTAMP),
  ('allergen-milk', 'Leche y derivados', 'leche-y-derivados', 6, CURRENT_TIMESTAMP),
  ('allergen-nuts', 'Frutos de cáscara', 'frutos-de-cascara', 7, CURRENT_TIMESTAMP),
  ('allergen-celery', 'Apio', 'apio', 8, CURRENT_TIMESTAMP),
  ('allergen-mustard', 'Mostaza', 'mostaza', 9, CURRENT_TIMESTAMP),
  ('allergen-sesame', 'Granos de sésamo', 'granos-de-sesamo', 10, CURRENT_TIMESTAMP),
  ('allergen-sulphites', 'Dióxido de azufre y sulfitos', 'dioxido-de-azufre-y-sulfitos', 11, CURRENT_TIMESTAMP),
  ('allergen-lupin', 'Altramuces', 'altramuces', 12, CURRENT_TIMESTAMP),
  ('allergen-molluscs', 'Moluscos', 'moluscos', 13, CURRENT_TIMESTAMP);
