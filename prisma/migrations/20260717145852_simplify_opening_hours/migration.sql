/*
  Warnings:

  - You are about to drop the column `closed` on the `OpeningHour` table. All the data in the column will be lost.
  - Made the column `closes` on table `OpeningHour` required. This step will fail if there are existing NULL values in that column.
  - Made the column `opens` on table `OpeningHour` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_OpeningHour" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayOfWeek" INTEGER NOT NULL,
    "opens" TEXT NOT NULL,
    "closes" TEXT NOT NULL,
    "label" TEXT
);
INSERT INTO "new_OpeningHour" ("closes", "dayOfWeek", "id", "label", "opens") SELECT "closes", "dayOfWeek", "id", "label", "opens" FROM "OpeningHour";
DROP TABLE "OpeningHour";
ALTER TABLE "new_OpeningHour" RENAME TO "OpeningHour";
CREATE INDEX "OpeningHour_dayOfWeek_idx" ON "OpeningHour"("dayOfWeek");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
