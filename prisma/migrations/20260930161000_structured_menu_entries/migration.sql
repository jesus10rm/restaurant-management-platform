-- Preserve all legacy text and rows; opting in is an explicit admin action.
ALTER TABLE "DailyMenu" ADD COLUMN "structuredEntries" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "MenuEspecial" ADD COLUMN "structuredEntries" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "FixedMenu" ADD COLUMN "structuredEntries" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "MenuEntry" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "section" TEXT NOT NULL DEFAULT '',
  "order" INTEGER NOT NULL DEFAULT 0,
  "dailyMenuId" TEXT,
  "specialSectionId" TEXT,
  "fixedMenuId" TEXT,
  "menuItemId" TEXT,
  "isVegetarian" BOOLEAN NOT NULL DEFAULT false,
  "isVegan" BOOLEAN NOT NULL DEFAULT false,
  "isGlutenFree" BOOLEAN NOT NULL DEFAULT false,
  "dietaryInfoReviewedAt" DATETIME,
  "allergensReviewedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "MenuEntry_exactly_one_owner" CHECK (
    ("dailyMenuId" IS NOT NULL) + ("specialSectionId" IS NOT NULL) + ("fixedMenuId" IS NOT NULL) = 1
  ),
  CONSTRAINT "MenuEntry_reference_has_no_local_review" CHECK (
    "menuItemId" IS NULL OR ("dietaryInfoReviewedAt" IS NULL AND "allergensReviewedAt" IS NULL)
  ),
  CONSTRAINT "MenuEntry_dailyMenuId_fkey" FOREIGN KEY ("dailyMenuId") REFERENCES "DailyMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MenuEntry_specialSectionId_fkey" FOREIGN KEY ("specialSectionId") REFERENCES "MenuEspecialSeccion"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MenuEntry_fixedMenuId_fkey" FOREIGN KEY ("fixedMenuId") REFERENCES "FixedMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MenuEntry_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "MenuItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "MenuEntry_dailyMenuId_order_idx" ON "MenuEntry"("dailyMenuId", "order");
CREATE INDEX "MenuEntry_specialSectionId_order_idx" ON "MenuEntry"("specialSectionId", "order");
CREATE INDEX "MenuEntry_fixedMenuId_order_idx" ON "MenuEntry"("fixedMenuId", "order");
CREATE INDEX "MenuEntry_menuItemId_idx" ON "MenuEntry"("menuItemId");

CREATE TABLE "MenuEntryAllergen" (
  "entryId" TEXT NOT NULL,
  "allergenId" TEXT NOT NULL,
  PRIMARY KEY ("entryId", "allergenId"),
  CONSTRAINT "MenuEntryAllergen_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "MenuEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "MenuEntryAllergen_allergenId_fkey" FOREIGN KEY ("allergenId") REFERENCES "Allergen"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "MenuEntryAllergen_allergenId_idx" ON "MenuEntryAllergen"("allergenId");
