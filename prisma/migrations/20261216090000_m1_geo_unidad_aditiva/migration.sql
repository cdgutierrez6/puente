-- M1 (T3.2) — Geografía mundial ADITIVA (ADR-0004). Idempotente: se puede re-ejecutar.
-- Solo AÑADE: 4 tablas nuevas, 1 enum, 1 columna nullable (caso.geoUnidadId) y sus índices/FK/CHECK.
-- No toca departamento, municipio, zona_base, zona_vulnerabilidad ni caso."codMpio" (NOT NULL se
-- conserva: decisión D8). El código anterior sigue funcionando contra este esquema (expand/contract).
--
-- REVERSA: ./down.sql (Prisma no la ejecuta; la corre una persona si hay que revertir el esquema).
-- Los CHECK no los modela Prisma: viven aquí y los verifica src/core/geo/__tests__/migracion-m1.test.ts.

-- CreateEnum (CREATE TYPE no admite IF NOT EXISTS)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'GeoFuente') THEN
    CREATE TYPE "GeoFuente" AS ENUM ('GEONAMES', 'DANE_DIVIPOLA', 'MANUAL');
  END IF;
END $$;

-- Procedencia y licencia por carga.
CREATE TABLE IF NOT EXISTS "geo_fuente_release" (
    "id" UUID NOT NULL,
    "fuente" "GeoFuente" NOT NULL,
    "version" TEXT NOT NULL,
    "licencia" TEXT NOT NULL,
    "atribucion" TEXT NOT NULL,
    "urlFuente" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "obtenidoEn" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "geo_fuente_release_pkey" PRIMARY KEY ("id")
);

-- Unidad administrativa (país a ADM3). Id estable; `validoHasta` en vez de borrar.
CREATE TABLE IF NOT EXISTS "geo_unidad" (
    "id" UUID NOT NULL,
    "paisIso2" CHAR(2) NOT NULL,
    "nivel" SMALLINT NOT NULL,
    "parentId" UUID,
    "ruta" TEXT NOT NULL,
    "fuente" "GeoFuente" NOT NULL,
    "fuenteId" TEXT NOT NULL,
    "codigoLocal" TEXT,
    "nombre" TEXT NOT NULL,
    "nombreAscii" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "poblacion" INTEGER,
    "legacyCodDane" CHAR(5),
    "validoDesde" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validoHasta" TIMESTAMP(3),
    "reemplazadaPorId" UUID,
    "creadaEnReleaseId" UUID NOT NULL,
    "vistaEnReleaseId" UUID NOT NULL,
    CONSTRAINT "geo_unidad_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "geo_unidad_nombre" (
    "unidadId" UUID NOT NULL,
    "idioma" VARCHAR(8) NOT NULL,
    "nombre" TEXT NOT NULL,
    "preferido" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "geo_unidad_nombre_pkey" PRIMARY KEY ("unidadId","idioma","nombre")
);

CREATE TABLE IF NOT EXISTS "organizacion_cobertura" (
    "organizacionId" UUID NOT NULL,
    "geoUnidadId" UUID NOT NULL,
    CONSTRAINT "organizacion_cobertura_pkey" PRIMARY KEY ("organizacionId","geoUnidadId")
);

-- ÚNICA modificación de una tabla existente: una columna nullable (sin default, sin backfill aquí).
ALTER TABLE "caso" ADD COLUMN IF NOT EXISTS "geoUnidadId" UUID;

-- Índices (los nombres son los que genera Prisma, para que `migrate dev` no detecte deriva).
CREATE UNIQUE INDEX IF NOT EXISTS "geo_fuente_release_fuente_version_key" ON "geo_fuente_release"("fuente", "version");
CREATE UNIQUE INDEX IF NOT EXISTS "geo_unidad_legacyCodDane_key" ON "geo_unidad"("legacyCodDane");
CREATE UNIQUE INDEX IF NOT EXISTS "geo_unidad_fuente_fuenteId_key" ON "geo_unidad"("fuente", "fuenteId");
CREATE INDEX IF NOT EXISTS "geo_unidad_paisIso2_nivel_idx" ON "geo_unidad"("paisIso2", "nivel");
CREATE INDEX IF NOT EXISTS "geo_unidad_parentId_idx" ON "geo_unidad"("parentId");
-- text_pattern_ops: permite WHERE ruta LIKE 'CO/05/%' con índice (roll-up por prefijo).
CREATE INDEX IF NOT EXISTS "geo_unidad_ruta_idx" ON "geo_unidad"("ruta" text_pattern_ops);
CREATE INDEX IF NOT EXISTS "geo_unidad_reemplazadaPorId_idx" ON "geo_unidad"("reemplazadaPorId");
CREATE INDEX IF NOT EXISTS "geo_unidad_creadaEnReleaseId_idx" ON "geo_unidad"("creadaEnReleaseId");
CREATE INDEX IF NOT EXISTS "geo_unidad_vistaEnReleaseId_idx" ON "geo_unidad"("vistaEnReleaseId");
CREATE INDEX IF NOT EXISTS "organizacion_cobertura_geoUnidadId_idx" ON "organizacion_cobertura"("geoUnidadId");
CREATE INDEX IF NOT EXISTS "caso_geoUnidadId_idx" ON "caso"("geoUnidadId");

-- Claves foráneas y CHECK (ADD CONSTRAINT no admite IF NOT EXISTS: bloque condicional).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_parentId_fkey') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_parentId_fkey"
      FOREIGN KEY ("parentId") REFERENCES "geo_unidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_reemplazadaPorId_fkey') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_reemplazadaPorId_fkey"
      FOREIGN KEY ("reemplazadaPorId") REFERENCES "geo_unidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_creadaEnReleaseId_fkey') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_creadaEnReleaseId_fkey"
      FOREIGN KEY ("creadaEnReleaseId") REFERENCES "geo_fuente_release"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_vistaEnReleaseId_fkey') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_vistaEnReleaseId_fkey"
      FOREIGN KEY ("vistaEnReleaseId") REFERENCES "geo_fuente_release"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_nombre_unidadId_fkey') THEN
    ALTER TABLE "geo_unidad_nombre" ADD CONSTRAINT "geo_unidad_nombre_unidadId_fkey"
      FOREIGN KEY ("unidadId") REFERENCES "geo_unidad"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizacion_cobertura_organizacionId_fkey') THEN
    ALTER TABLE "organizacion_cobertura" ADD CONSTRAINT "organizacion_cobertura_organizacionId_fkey"
      FOREIGN KEY ("organizacionId") REFERENCES "organizacion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'organizacion_cobertura_geoUnidadId_fkey') THEN
    ALTER TABLE "organizacion_cobertura" ADD CONSTRAINT "organizacion_cobertura_geoUnidadId_fkey"
      FOREIGN KEY ("geoUnidadId") REFERENCES "geo_unidad"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'caso_geoUnidadId_fkey') THEN
    ALTER TABLE "caso" ADD CONSTRAINT "caso_geoUnidadId_fkey"
      FOREIGN KEY ("geoUnidadId") REFERENCES "geo_unidad"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  -- Invariantes que Prisma no expresa. Una fila que los viole es un bug del ETL, no dato "raro".
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_nivel_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_nivel_chk" CHECK ("nivel" BETWEEN 0 AND 3);
  END IF;
  -- La ruta empieza por el país y tiene exactamente `nivel` separadores ("CO" · "CO/05" · "CO/05/05001").
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_ruta_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_ruta_chk" CHECK (
      split_part("ruta", '/', 1) = "paisIso2"
      AND (length("ruta") - length(replace("ruta", '/', ''))) = "nivel"
    );
  END IF;
  -- Solo el nivel 0 (país) no tiene padre.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_padre_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_padre_chk" CHECK (("nivel" = 0) = ("parentId" IS NULL));
  END IF;
  -- legacyCodDane solo existe para un municipio DANE (Colombia, nivel 2): sostiene el 1:1.
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_legacy_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_legacy_chk" CHECK (
      "legacyCodDane" IS NULL OR ("paisIso2" = 'CO' AND "nivel" = 2)
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_vigencia_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_vigencia_chk" CHECK (
      "validoHasta" IS NULL OR "validoHasta" >= "validoDesde"
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'geo_unidad_centroide_chk') THEN
    ALTER TABLE "geo_unidad" ADD CONSTRAINT "geo_unidad_centroide_chk" CHECK (
      ("lat" IS NULL OR "lat" BETWEEN -90 AND 90) AND ("lng" IS NULL OR "lng" BETWEEN -180 AND 180)
    );
  END IF;
END $$;
