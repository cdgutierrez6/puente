import { Prisma, type PrismaClient, type FaseIncidente } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { calcularIndiceZona } from "./indice";
import { getIncidenteActivo } from "../incidentes/activo";
import { UMBRAL_K_ANONIMATO, type CapasZona } from "./contract";

/**
 * Cómputo y persistencia del índice de vulnerabilidad por zona para el incidente activo.
 *
 * Capas: `impactoEvento` (solicitudes agregadas) + `ipm`/`amenaza` reales de ZonaBase (DANE/NSR-10).
 * `exposicion` (población) sigue pendiente → se excluye globalmente del cómputo. Para que el ranking
 * sea COMPARABLE entre zonas, TODAS usan el mismo vector de capas: ipm/amenaza que falten se IMPUTAN
 * a un valor NEUTRO (no se renormalizan hacia fuera, lo que inflaría a las zonas sin datos).
 */
export const UMBRAL_SMALL_CELL = UMBRAL_K_ANONIMATO; // fuente única en contract.ts

/** Valor neutro para imputar una capa estructural ausente (no conocemos → asumimos medio). */
export const CAPA_NEUTRA = 0.5;

/**
 * Referencia de saturación del impacto: `bruto` (casos + críticos) que se considera impacto
 * ALTO (índice ~1). Escala ABSOLUTA log-saturante → comparable en el tiempo y entre incidentes
 * (no relativa al máximo, que haría que 1 sola zona marcara siempre 100%).
 */
export const REF_IMPACTO = 100;

interface FilaAgg {
  codMpio: string;
  total: bigint | number;
  criticos: bigint | number;
}
const n = (v: bigint | number): number => (typeof v === "bigint" ? Number(v) : v);
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);

export async function computarIndicesZona(
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
  incidenteIdOverride?: string,
): Promise<{ incidenteId: string; zonas: number } | null> {
  const incidente = incidenteIdOverride
    ? await db.incidente.findUnique({ where: { id: incidenteIdOverride }, select: { id: true, fase: true } })
    : await getIncidenteActivo(db); // fuente única (mismo incidente que el intake y el banner)
  if (!incidente || incidente.fase === "CERRADO") return null;
  const fase = incidente.fase as Exclude<FaseIncidente, "CERRADO">;

  // Solo casos FRESCOS (no vencidos) → el índice refleja la necesidad ACTUAL, no la histórica
  // (coherente con la frescura del mapa; lección Verificado19s: los pedidos viejos engañan).
  const filas = await db.$queryRaw<FilaAgg[]>`
    SELECT c."codMpio" AS "codMpio",
           count(*) AS total,
           count(*) FILTER (WHERE c."prioridadNivel" = 'CRITICO') AS criticos
    FROM caso c
    WHERE c."incidenteId" = ${incidente.id}::uuid
      AND (c."caducaEn" IS NULL OR c."caducaEn" >= now())
    GROUP BY c."codMpio"
  `;

  // Impacto del evento en escala ABSOLUTA log-saturante (críticos pesan doble).
  const bruto = (f: FilaAgg) => n(f.total) + n(f.criticos);
  const impactoDe = (f: FilaAgg) => clamp01(Math.log1p(bruto(f)) / Math.log1p(REF_IMPACTO));

  const codMpios = filas.map((f) => f.codMpio);

  // Capas ESTRUCTURALES reales (ZonaBase): ipm + amenaza si existen para el municipio.
  const bases = await db.zonaBase.findMany({
    where: { codMpio: { in: codMpios } },
    select: { codMpio: true, ipm: true, amenaza: true, exposicion: true },
  });
  const baseDe = new Map(bases.map((b) => [b.codMpio, b]));

  // Atómico: limpiar zonas del incidente que ya no tienen casos + upsert de las actuales.
  await db.$transaction(async (tx) => {
    await tx.zonaVulnerabilidad.deleteMany({
      where: { incidenteId: incidente.id, codMpio: { notIn: codMpios.length ? codMpios : ["__ninguna__"] } },
    });
    for (const f of filas) {
      const base = baseDe.get(f.codMpio);
      // TODAS las zonas usan las MISMAS capas conocidas (impacto+ipm+amenaza) → comparables.
      // ipm/amenaza ausentes se imputan a NEUTRO (no se excluyen, lo que dejaría el impacto sin
      // diluir e inflaría a las zonas sin datos). `exposicion` se excluye globalmente (sin datos).
      const capas: CapasZona = {
        ipm: base?.ipm ?? CAPA_NEUTRA,
        amenaza: base?.amenaza ?? CAPA_NEUTRA,
        exposicion: 0, // fuera de capasConocidas → ignorada
        impactoEvento: impactoDe(f),
      };
      const conocidas: (keyof CapasZona)[] = ["impactoEvento", "ipm", "amenaza"];
      const res = calcularIndiceZona(
        { codMpio: f.codMpio, fase, capas, capasConocidas: conocidas, soporteMuestral: n(f.total) },
        UMBRAL_SMALL_CELL,
      );
      const datos = {
        faseCalculo: fase,
        indice: res.indice,
        capas: res.capas as unknown as Prisma.InputJsonValue,
        pesos: res.pesos as unknown as Prisma.InputJsonValue,
        calculadoEn: ahora,
      };
      await tx.zonaVulnerabilidad.upsert({
        where: { incidenteId_codMpio: { incidenteId: incidente.id, codMpio: f.codMpio } },
        create: { incidenteId: incidente.id, codMpio: f.codMpio, ...datos },
        update: datos,
      });
    }
  });

  return { incidenteId: incidente.id, zonas: filas.length };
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
