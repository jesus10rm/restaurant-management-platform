-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Mesa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "zonaId" TEXT NOT NULL,
    "capacityMin" INTEGER NOT NULL DEFAULT 1,
    "capacityMax" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "gridX" INTEGER NOT NULL DEFAULT 0,
    "gridY" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Mesa_zonaId_fkey" FOREIGN KEY ("zonaId") REFERENCES "Zona" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Mesa" ("active", "capacityMax", "capacityMin", "createdAt", "id", "label", "order", "updatedAt", "zonaId") SELECT "active", "capacityMax", "capacityMin", "createdAt", "id", "label", "order", "updatedAt", "zonaId" FROM "Mesa";
DROP TABLE "Mesa";
ALTER TABLE "new_Mesa" RENAME TO "Mesa";
CREATE INDEX "Mesa_active_idx" ON "Mesa"("active");
CREATE INDEX "Mesa_zonaId_idx" ON "Mesa"("zonaId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

