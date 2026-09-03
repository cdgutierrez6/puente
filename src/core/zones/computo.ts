import { Prisma, type PrismaClient, type FaseIncidente } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { calcularIndiceZona } from "./indice";
import type { CapasZona } from "./contract";

/**
 * Cómputo y persistencia del índice de vulnerabilidad por zona para el incidente activo.
 *
 * HONESTO sobre los datos: hoy solo tenemos la capa `impactoEvento` (de nuestras propias
 * solicitudes agregadas). Las capas estructurales (ipm/amenaza/exposicion) quedan en 0 hasta
 * seedear DANE IPM / SGC / UNGRD (ver docs/DEUDA.md). En fase AGUDA el impacto del evento pesa
 * 0.5, así que el ranking ya es útil; en RECUPERACION mejorará al cargar el IPM.
 */
export const UMBRAL_SMALL_CELL = 5;

interface FilaAgg {
  codMpio: string;
  total: bigint | number;
  criticos: bigint | number;
}
const n = (v: bigint | number): number => (typeof v === "bigint" ? Number(v) : v);

export async function computarIndicesZona(
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
  incidenteIdOverride?: string,
): Promise<{ incidenteId: string; zonas: number } | null> {
  const incidente = incidenteIdOverride
    ? await db.incidente.findUnique({ where: { id: incidenteIdOverride }, select: { id: true, fase: true } })
    : await db.incidente.findFirst({
        where: { fase: { not: "CERRADO" } },
        orderBy: { iniciadoEn: "desc" },
        select: { id: true, fase: true },
      });
  if (!incidente || incidente.fase === "CERRADO") return null;
  const fase = incidente.fase as Exclude<FaseIncidente, "CERRADO">;

  const filas = await db.$queryRaw<FilaAgg[]>`
    SELECT c."codMpio" AS "codMpio",
           count(*) AS total,
           count(*) FILTER (WHERE c."prioridadNivel" = 'CRITICO') AS criticos
    FROM caso c
    WHERE c."incidenteId" = ${incidente.id}::uuid
    GROUP BY c."codMpio"
  `;

  // Impacto del evento normalizado 0..1 relativo al máximo (los críticos pesan doble).
  const bruto = (f: FilaAgg) => n(f.total) + n(f.criticos);
  const maxBruto = filas.reduce((m, f) => Math.max(m, bruto(f)), 0);

  let zonas = 0;
  for (const f of filas) {
    const impactoEvento = maxBruto > 0 ? bruto(f) / maxBruto : 0;
    // Capas estructurales: 0 hasta seedear las fuentes públicas (DEUDA).
    const capas: CapasZona = { ipm: 0, amenaza: 0, exposicion: 0, impactoEvento };
    const res = calcularIndiceZona(
      { codMpio: f.codMpio, fase, capas, soporteMuestral: n(f.total) },
      UMBRAL_SMALL_CELL,
    );

    await db.zonaVulnerabilidad.upsert({
      where: { incidenteId_codMpio: { incidenteId: incidente.id, codMpio: f.codMpio } },
      create: {
        incidenteId: incidente.id,
        codMpio: f.codMpio,
        faseCalculo: fase,
        indice: res.indice,
        capas: res.capas as unknown as Prisma.InputJsonValue,
        pesos: res.pesos as unknown as Prisma.InputJsonValue,
        calculadoEn: ahora,
      },
      update: {
        faseCalculo: fase,
        indice: res.indice,
        capas: res.capas as unknown as Prisma.InputJsonValue,
        pesos: res.pesos as unknown as Prisma.InputJsonValue,
        calculadoEn: ahora,
      },
    });
    zonas++;
  }

  return { incidenteId: incidente.id, zonas };
}

export interface ZonaRankeada {
  codMpio: string;
  nombre: string;
  indice: number;
  capas: CapasZona;
  soporte: number;
}

/** Zonas del incidente activo, ordenadas por índice descendente (para el panel de análisis). */
export async function zonasRankeadas(
  db: PrismaClient = prismaDefault,
  incidenteIdOverride?: string,
): Promise<ZonaRankeada[]> {
  const incidente = incidenteIdOverride
    ? { id: incidenteIdOverride }
    : await db.incidente.findFirst({
        where: { fase: { not: "CERRADO" } },
        orderBy: { iniciadoEn: "desc" },
        select: { id: true },
      });
  if (!incidente) return [];

  const zonas = await db.zonaVulnerabilidad.findMany({
    where: { incidenteId: incidente.id },
    orderBy: { indice: "desc" },
    include: { municipio: { select: { nombre: true } } },
  });

  // Soporte (nº de casos) por zona para mostrar contexto.
  const soportes = await db.caso.groupBy({
    by: ["codMpio"],
    where: { incidenteId: incidente.id },
    _count: { _all: true },
  });
  const soporteDe = new Map(soportes.map((s) => [s.codMpio, s._count._all]));

  return zonas.map((z) => ({
    codMpio: z.codMpio,
    nombre: z.municipio.nombre,
    indice: z.indice,
    capas: z.capas as unknown as CapasZona,
    soporte: soporteDe.get(z.codMpio) ?? 0,
  }));
}
