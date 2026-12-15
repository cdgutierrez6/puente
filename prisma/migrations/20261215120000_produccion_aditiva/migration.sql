-- Migración ADITIVA para producción (Vercel + Neon). Idempotente: se puede re-ejecutar.
-- Solo añade; no toca ni borra nada existente, así el código anterior sigue funcionando
-- contra este esquema (rollback de código seguro, patrón expand/contract).
--
-- ROLLBACK manual (no lo ejecuta Prisma; solo si hay que revertir el esquema):
--   ALTER TABLE "organizacion" DROP CONSTRAINT IF EXISTS "organizacion_aprobadoPorId_fkey",
--     DROP CONSTRAINT IF EXISTS "organizacion_revocadoPorId_fkey";
--   DROP INDEX IF EXISTS "organizacion_aprobadoPorId_idx", "organizacion_revocadoPorId_idx";
--   ALTER TABLE "organizacion" DROP COLUMN IF EXISTS "aprobadoPorId", DROP COLUMN IF EXISTS "aprobadoEn",
--     DROP COLUMN IF EXISTS "revocadoPorId", DROP COLUMN IF EXISTS "revocadoEn";
--   ALTER TABLE "usuario" DROP COLUMN IF EXISTS "suspendidoEn";
--   ALTER TABLE "caso_contacto" DROP COLUMN IF EXISTS "ubicacionCifrada";
--   DROP TABLE IF EXISTS "rate_limit";

-- Cuenta suspendida (la BD manda sobre el JWT). null = activa.
ALTER TABLE "usuario" ADD COLUMN IF NOT EXISTS "suspendidoEn" TIMESTAMP(3);

-- Ubicación exacta cifrada; latExacta/lngExacta se conservan.
ALTER TABLE "caso_contacto" ADD COLUMN IF NOT EXISTS "ubicacionCifrada" TEXT;

-- Quién aprobó/revocó la verificación de una organización (sin backfill).
ALTER TABLE "organizacion"
  ADD COLUMN IF NOT EXISTS "aprobadoPorId" UUID,
  ADD COLUMN IF NOT EXISTS "aprobadoEn" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "revocadoPorId" UUID,
  ADD COLUMN IF NOT EXISTS "revocadoEn" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "organizacion_aprobadoPorId_idx" ON "organizacion"("aprobadoPorId");
CREATE INDEX IF NOT EXISTS "organizacion_revocadoPorId_idx" ON "organizacion"("revocadoPorId");

-- ADD CONSTRAINT no admite IF NOT EXISTS: se protege con un bloque condicional.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizacion_aprobadoPorId_fkey') THEN
    ALTER TABLE "organizacion" ADD CONSTRAINT "organizacion_aprobadoPorId_fkey"
      FOREIGN KEY ("aprobadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizacion_revocadoPorId_fkey') THEN
    ALTER TABLE "organizacion" ADD CONSTRAINT "organizacion_revocadoPorId_fkey"
      FOREIGN KEY ("revocadoPorId") REFERENCES "usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Limitador de tasa distribuido (ventana fija). PK en clave => upsert atómico.
CREATE TABLE IF NOT EXISTS "rate_limit" (
    "clave" TEXT NOT NULL,
    "conteo" INTEGER NOT NULL,
    "reinicio_en" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "rate_limit_pkey" PRIMARY KEY ("clave")
);
CREATE INDEX IF NOT EXISTS "rate_limit_reinicio_en_idx" ON "rate_limit"("reinicio_en");
