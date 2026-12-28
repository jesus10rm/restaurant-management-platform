-- CreateTable
CREATE TABLE "Etiqueta" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombre" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "orden" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "MesaUnion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reservaId" TEXT NOT NULL,
    "mesaId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MesaUnion_reservaId_fkey" FOREIGN KEY ("reservaId") REFERENCES "Reserva" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MesaUnion_mesaId_fkey" FOREIGN KEY ("mesaId") REFERENCES "Mesa" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_EtiquetaToReserva" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_EtiquetaToReserva_A_fkey" FOREIGN KEY ("A") REFERENCES "Etiqueta" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_EtiquetaToReserva_B_fkey" FOREIGN KEY ("B") REFERENCES "Reserva" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MesaUnion_mesaId_idx" ON "MesaUnion"("mesaId");

-- CreateIndex
CREATE UNIQUE INDEX "MesaUnion_reservaId_mesaId_key" ON "MesaUnion"("reservaId", "mesaId");

-- CreateIndex
CREATE UNIQUE INDEX "_EtiquetaToReserva_AB_unique" ON "_EtiquetaToReserva"("A", "B");

-- CreateIndex
CREATE INDEX "_EtiquetaToReserva_B_index" ON "_EtiquetaToReserva"("B");

