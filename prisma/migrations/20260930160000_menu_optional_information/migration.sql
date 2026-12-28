-- Optional restaurant-authored content. No defaults and no backfill.
ALTER TABLE "RestaurantInfo" ADD COLUMN "allergenNotice" TEXT;
ALTER TABLE "DailyMenu" ADD COLUMN "conditionsText" TEXT;
ALTER TABLE "MenuEspecial" ADD COLUMN "startsOn" TEXT;
ALTER TABLE "MenuEspecial" ADD COLUMN "endsOn" TEXT;
