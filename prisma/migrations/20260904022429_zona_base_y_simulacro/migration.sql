-- AlterTable
ALTER TABLE "incidente" ADD COLUMN     "esSimulacro" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "zona_base" (
    "codMpio" CHAR(5) NOT NULL,
    "ipm" DOUBLE PRECISION,
    "amenaza" DOUBLE PRECISION,
    "exposicion" DOUBLE PRECISION,
    "ipmPctRaw" DOUBLE PRECISION,
    "aaRaw" DOUBLE PRECISION,
    "fuenteIpm" TEXT,
    "fuenteAmenaza" TEXT,
    "actualizadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "zona_base_pkey" PRIMARY KEY ("codMpio")
);

-- AddForeignKey
ALTER TABLE "zona_base" ADD CONSTRAINT "zona_base_codMpio_fkey" FOREIGN KEY ("codMpio") REFERENCES "municipio"("codDane") ON DELETE CASCADE ON UPDATE CASCADE;
