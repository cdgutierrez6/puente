-- REVERSA de M1 (20261216090000_m1_geo_unidad_aditiva). Prisma no ejecuta este archivo.
-- Orden inverso a la migración: primero lo que depende de geo_unidad, al final el enum.
-- Pérdida de datos: SOLO lo añadido por M1 (geo_unidad*, organizacion_cobertura y caso.geoUnidadId).
-- departamento/municipio/caso."codMpio" no se tocan, así que la app anterior sigue intacta.
-- Después de ejecutarlo: DELETE FROM "_prisma_migrations" WHERE migration_name = '20261216090000_m1_geo_unidad_aditiva';
-- Es idempotente: se puede correr dos veces.

ALTER TABLE "caso" DROP CONSTRAINT IF EXISTS "caso_geoUnidadId_fkey";
DROP INDEX IF EXISTS "caso_geoUnidadId_idx";
ALTER TABLE "caso" DROP COLUMN IF EXISTS "geoUnidadId";

DROP TABLE IF EXISTS "organizacion_cobertura";
DROP TABLE IF EXISTS "geo_unidad_nombre";
-- DROP TABLE de geo_unidad arrastra sus índices, FK propias y CHECK.
DROP TABLE IF EXISTS "geo_unidad";
DROP TABLE IF EXISTS "geo_fuente_release";

DROP TYPE IF EXISTS "GeoFuente";
