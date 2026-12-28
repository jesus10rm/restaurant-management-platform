-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_DailyMenu" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "price" REAL NOT NULL DEFAULT 12.95,
    "riceSupplement" REAL NOT NULL DEFAULT 3,
    "startersText" TEXT NOT NULL DEFAULT '',
    "mainsText" TEXT NOT NULL DEFAULT '',
    "ricesText" TEXT NOT NULL DEFAULT '',
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_DailyMenu" ("active", "id", "mainsText", "price", "riceSupplement", "startersText", "updatedAt") SELECT "active", "id", "mainsText", "price", "riceSupplement", "startersText", "updatedAt" FROM "DailyMenu";
DROP TABLE "DailyMenu";
ALTER TABLE "new_DailyMenu" RENAME TO "DailyMenu";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
