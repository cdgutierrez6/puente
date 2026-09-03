import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { UMBRAL_K_ANONIMATO } from "./contract";

/**
 * Agregado del mapa por municipio — SIN PII y con PISO DE K-ANONIMATO.
 *
 * Regla de privacidad (Ley 1581 / small-cell): el mapa PÚBLICO solo publica zonas con al menos
 * K_ANONIMATO solicitudes. Una celda con total=1 delataría a una única persona vulnerable con
 * su ubicación. Las celdas por debajo del umbral se SUPRIMEN (el panel autenticado sí ve el
 * detalle individual; el público, no). Ver docs/adr/0002-mapa-k-anonimato.md.
 */
export const K_ANONIMATO = UMBRAL_K_ANONIMATO; // reexport para compatibilidad; fuente en contract.ts

export interface ZonaMapa {
  codMpio: string;
  nombre: string;
  lat: number;
  lng: number;
  total: number;
  criticos: number;
  desactualizados: number;
}

// Fila cruda (Postgres devuelve los count como bigint → string/bigint).
interface FilaRaw {
  codMpio: string;
  nombre: string;
  lat: number;
  lng: number;
  total: bigint | number;
  criticos: bigint | number;
  desactualizados: bigint | number;
}

const aEntero = (v: bigint | number): number => (typeof v === "bigint" ? Number(v) : v);

export async function agregadoMapa(db: PrismaClient = prismaDefault): Promise<ZonaMapa[]> {
  // Agregación por municipio de casos de incidentes activos, con centroide conocido.
  // Sin entradas del usuario → consulta segura. El HAVING impone el piso de k-anonimato en la DB.
  const filas = await db.$queryRaw<FilaRaw[]>`
    SELECT c."codMpio"                                                    AS "codMpio",
           m.nombre                                                       AS nombre,
           m.lat                                                          AS lat,
           m.lng                                                          AS lng,
           count(*)                                                       AS total,
           count(*) FILTER (WHERE c."prioridadNivel" = 'CRITICO')         AS criticos,
           count(*) FILTER (WHERE c."caducaEn" IS NOT NULL AND c."caducaEn" < now()) AS desactualizados
    FROM caso c
    JOIN municipio m  ON m."codDane" = c."codMpio"
    JOIN incidente i  ON i.id = c."incidenteId"
    WHERE i.fase <> 'CERRADO' AND m.lat IS NOT NULL AND m.lng IS NOT NULL
    GROUP BY c."codMpio", m.nombre, m.lat, m.lng
    HAVING count(*) >= ${K_ANONIMATO}
  `;

  return filas.map((f) => ({
    codMpio: f.codMpio,
    nombre: f.nombre,
    lat: f.lat,
    lng: f.lng,
    total: aEntero(f.total),
    criticos: aEntero(f.criticos),
    desactualizados: aEntero(f.desactualizados),
  }));
}
