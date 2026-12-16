import type { PrismaClient } from "@prisma/client";
import { verificarInvarianteMunicipioGeoUnidad, type Violacion } from "./invariante";

/** Lee la BD y aplica el invariante Municipio <-> GeoUnidad + la coherencia de `Caso.geoUnidadId`. */
export interface InformeAuditoriaGeo {
  readonly violaciones: readonly Violacion[];
  /** Casos cuyo geoUnidadId no corresponde al municipio de su `codMpio`. Debe ser 0. */
  readonly casosIncoherentes: number;
}

export async function auditarGeoColombia(db: PrismaClient): Promise<InformeAuditoriaGeo> {
  const [municipios, unidades, incoherentes] = await Promise.all([
    db.municipio.findMany({ select: { codDane: true, lat: true, lng: true } }),
    db.geoUnidad.findMany({
      where: { legacyCodDane: { not: null } },
      select: { legacyCodDane: true, lat: true, lng: true, validoHasta: true },
    }),
    db.$queryRaw<{ n: bigint }[]>`
      SELECT count(*) AS n
      FROM "caso" c JOIN "geo_unidad" g ON g."id" = c."geoUnidadId"
      WHERE g."legacyCodDane" IS DISTINCT FROM c."codMpio"`,
  ]);
  return {
    violaciones: verificarInvarianteMunicipioGeoUnidad(municipios, unidades),
    casosIncoherentes: Number(incoherentes[0]?.n ?? 0),
  };
}
