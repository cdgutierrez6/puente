import { Prisma, type PrismaClient, type FaseIncidente } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { calcularIndiceZona } from "./indice";
import { getIncidenteActivo } from "../incidentes/activo";
import { UMBRAL_K_ANONIMATO, type CapasZona } from "./contract";
import type { TipoIncidente } from "../domain/enums";

/**
 * Cómputo y persistencia del índice de vulnerabilidad por zona para el incidente activo.
 *
 * Capas: `impactoEvento` (solicitudes agregadas) + `ipm` (DANE) + `amenaza` sísmica (NSR-10) SOLO si el incidente es SISMO.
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

/** Datos estructurales de un municipio tal como salen de ZonaBase (cualquiera puede faltar). */
export interface BaseEstructural {
  ipm?: number | null;
  /** Amenaza SÍSMICA (NSR-10 Aa). Solo describe sismo; NO se debe leer para otros tipos. */
  amenaza?: number | null;
}

/**
 * Tipos de incidente cuya amenaza describe `ZonaBase.amenaza`. Hoy solo SISMO: ese campo es la
 * amenaza sísmica NSR-10. Usarla para una inundación priorizaría con el peligro equivocado.
 * Cuando exista una capa por tipo (ZonaAmenaza, T10.32) se añade aquí o se reemplaza esta regla.
 */
export const TIPOS_CON_AMENAZA_EN_ZONA_BASE: readonly TipoIncidente[] = ["SISMO"];

export const usaAmenazaDeZonaBase = (tipo: TipoIncidente): boolean =>
  TIPOS_CON_AMENAZA_EN_ZONA_BASE.includes(tipo);

/**
 * Arma las capas de UNA zona y cuáles cuentan como conocidas, según el tipo de incidente.
 * Pura (sin BD) para poder probar la regla. Para tipos distintos de SISMO ni siquiera toca
 * `base.amenaza`: la capa se EXCLUYE de `conocidas` y el índice renormaliza los pesos sobre el
 * resto (calcularIndiceZona), en vez de imputar un valor que parecería un dato.
 */
export function capasDeZona(
  tipo: TipoIncidente,
  base: BaseEstructural | undefined,
  impactoEvento: number,
): { capas: CapasZona; conocidas: (keyof CapasZona)[] } {
  const conAmenaza = usaAmenazaDeZonaBase(tipo);
  const conocidas: (keyof CapasZona)[] = conAmenaza
    ? ["impactoEvento", "ipm", "amenaza"]
    : ["impactoEvento", "ipm"];
  return {
    conocidas,
    capas: {
      ipm: base?.ipm ?? CAPA_NEUTRA,
      // Fuera de `conocidas` el valor se ignora; 0 es solo relleno de tipo, no un dato.
      amenaza: conAmenaza ? (base?.amenaza ?? CAPA_NEUTRA) : 0,
      exposicion: 0, // fuera de capasConocidas → ignorada
      impactoEvento,
    },
  };
}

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
  // El tipo decide qué capa de amenaza aplica (getIncidenteActivo no lo expone; lectura mínima).
  const tipoFila = await db.incidente.findUnique({ where: { id: incidente.id }, select: { tipo: true } });
  const tipo: TipoIncidente = tipoFila?.tipo ?? "OTRO";
  const leeAmenaza = usaAmenazaDeZonaBase(tipo);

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
    // `amenaza` (sísmica) solo se pide si el incidente es sísmico.
    select: { codMpio: true, ipm: true, amenaza: leeAmenaza, exposicion: true },
  });
  const baseDe = new Map(bases.map((b) => [b.codMpio, b]));

  // Atómico: limpiar zonas del incidente que ya no tienen casos + upsert de las actuales.
  await db.$transaction(async (tx) => {
    await tx.zonaVulnerabilidad.deleteMany({
      where: { incidenteId: incidente.id, codMpio: { notIn: codMpios.length ? codMpios : ["__ninguna__"] } },
    });
    for (const f of filas) {
      const base = baseDe.get(f.codMpio);
      // TODAS las zonas del incidente usan las MISMAS capas conocidas → comparables.
      // ipm (y amenaza si aplica) ausentes se imputan a NEUTRO; una capa sin dato para el TIPO
      // (p. ej. amenaza en inundación) se excluye y los pesos se renormalizan.
      const { capas, conocidas } = capasDeZona(tipo, base, impactoDe(f));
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
