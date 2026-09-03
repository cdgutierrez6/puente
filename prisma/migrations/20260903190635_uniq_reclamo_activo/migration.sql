-- INVARIANTE DURA: como máximo 1 reclamo ACTIVO por item de ayuda.
-- Impide el doble despacho a nivel de base de datos (no solo en la app).
-- Índice único PARCIAL — Prisma no lo expresa en el schema, va como SQL crudo.
CREATE UNIQUE INDEX IF NOT EXISTS "uniq_reclamo_activo"
  ON "reclamo" ("itemId")
  WHERE "estado" = 'ACTIVO';
