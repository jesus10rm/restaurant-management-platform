-- CreateTable
CREATE TABLE "MenuEspecial" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "precio" REAL NOT NULL,
    "tipo" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "MenuEspecialSeccion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "menuEspecialId" TEXT NOT NULL,
    CONSTRAINT "MenuEspecialSeccion_menuEspecialId_fkey" FOREIGN KEY ("menuEspecialId") REFERENCES "MenuEspecial" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MenuEspecialItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "seccionId" TEXT NOT NULL,
    CONSTRAINT "MenuEspecialItem_seccionId_fkey" FOREIGN KEY ("seccionId") REFERENCES "MenuEspecialSeccion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "MenuEspecial_slug_key" ON "MenuEspecial"("slug");

-- CreateIndex
CREATE INDEX "MenuEspecialSeccion_menuEspecialId_idx" ON "MenuEspecialSeccion"("menuEspecialId");

-- CreateIndex
CREATE INDEX "MenuEspecialItem_seccionId_idx" ON "MenuEspecialItem"("seccionId");

