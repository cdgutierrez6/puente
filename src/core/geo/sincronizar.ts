import type { PrismaClient } from "@prisma/client";
import { NOMBRE_PAIS_COLOMBIA, PAIS_COLOMBIA, planificarUnidadesDane, type UnidadPlanificada } from "./dane";

/**
 * Siembra `geo_unidad` para Colombia a partir de Departamento/Municipio (DANE manda).
 *
 * Reglas (ADR-0004):
 *  - IDEMPOTENTE: correrlo dos veces no duplica ni cambia ids (upsert por (fuente, fuenteId)).
 *  - NUNCA BORRA: una unidad que ya no está en DANE recibe `validoHasta`; su id sigue existiendo.
 *  - Solo AÑADE sobre lo existente: no modifica Municipio/Departamento ni `Caso.codMpio`.
 *  - El backfill de `Caso.geoUnidadId` solo toca filas con la columna en null.
 */

const PAIS_RELEASE_VERSION = "colombia-nivel-0-v1";
const TIEMPO_MAX_TX_MS = 120_000;

export interface ResultadoSincronizacion {
  readonly releaseId: string;
  readonly departamentos: number;
  readonly municipios: number;
  readonly retiradas: number;
  readonly casosEnlazados: number;
}

/**
 * Licencia y atribución de DANE: su fuente de verdad es `scripts/geo/fuentes.ts`. Se RECIBEN (no se
 * importan) para que `src/` no dependa de `scripts/`; el script de siembra las pasa y un test
 * compara contra esa fuente.
 */
export interface ProcedenciaDane {
  readonly licencia: string;
  readonly atribucion: string;
}

export async function sincronizarGeoColombia(
  db: PrismaClient,
  procedencia: ProcedenciaDane,
  opciones: { readonly rellenarCasos?: boolean } = {},
): Promise<ResultadoSincronizacion> {
  const [departamentos, municipios] = await Promise.all([
    db.departamento.findMany({ select: { codDane: true, nombre: true } }),
    db.municipio.findMany({ select: { codDane: true, codDepto: true, nombre: true, lat: true, lng: true } }),
  ]);
  const plan = planificarUnidadesDane(departamentos, municipios);

  return db.$transaction(
    async (tx) => {
      const ahora = new Date();

      // sha256 de las FILAS de entrada (esta carga se deriva de la BD, no de un archivo descargado):
      // lo dice `urlFuente`, que apunta al dataset de origen que alimentó el seed de DANE.
      const release = await tx.geoFuenteRelease.upsert({
        where: { fuente_version: { fuente: "DANE_DIVIPOLA", version: `derivado-bd-${plan.sha256.slice(0, 12)}` } },
        create: {
          fuente: "DANE_DIVIPOLA",
          version: `derivado-bd-${plan.sha256.slice(0, 12)}`,
          licencia: procedencia.licencia,
          atribucion: procedencia.atribucion,
          urlFuente: "https://www.datos.gov.co/resource/gdxc-w37w.json",
          sha256: plan.sha256,
          obtenidoEn: ahora,
        },
        update: {},
      });

      // Nivel 0. GeoNames lo aportará cuando exista su ETL; hasta entonces es un dato manual mínimo
      // (nombre + ISO2). Cuando llegue GeoNames debe ADOPTAR esta fila (cambiar fuente), no crear otra.
      const releasePais = await tx.geoFuenteRelease.upsert({
        where: { fuente_version: { fuente: "MANUAL", version: PAIS_RELEASE_VERSION } },
        create: {
          fuente: "MANUAL",
          version: PAIS_RELEASE_VERSION,
          licencia: "no-aplica (código ISO 3166-1 y nombre del país)",
          atribucion: "Puente (dato manual).",
          urlFuente: "https://www.iso.org/iso-3166-country-codes.html",
          sha256: "n/a",
          obtenidoEn: ahora,
        },
        update: {},
      });
      const pais = await tx.geoUnidad.upsert({
        where: { fuente_fuenteId: { fuente: "MANUAL", fuenteId: PAIS_COLOMBIA } },
        create: {
          paisIso2: PAIS_COLOMBIA,
          nivel: 0,
          ruta: PAIS_COLOMBIA,
          fuente: "MANUAL",
          fuenteId: PAIS_COLOMBIA,
          nombre: NOMBRE_PAIS_COLOMBIA,
          creadaEnReleaseId: releasePais.id,
          vistaEnReleaseId: releasePais.id,
        },
        update: { vistaEnReleaseId: releasePais.id, validoHasta: null },
      });

      const sembrar = async (u: UnidadPlanificada, parentId: string): Promise<string> => {
        const datos = {
          nombre: u.nombre,
          lat: u.lat,
          lng: u.lng,
          codigoLocal: u.codigoLocal,
          vistaEnReleaseId: release.id,
          validoHasta: null, // si DANE la vuelve a traer, vuelve a estar vigente
        };
        const fila = await tx.geoUnidad.upsert({
          where: { fuente_fuenteId: { fuente: "DANE_DIVIPOLA", fuenteId: u.fuenteId } },
          create: {
            ...datos,
            paisIso2: PAIS_COLOMBIA,
            nivel: u.nivel,
            parentId,
            ruta: u.ruta,
            fuente: "DANE_DIVIPOLA",
            fuenteId: u.fuenteId,
            legacyCodDane: u.legacyCodDane,
            creadaEnReleaseId: release.id,
          },
          // ids, ruta, padre y legacyCodDane son estables: no se reescriben.
          update: datos,
          select: { id: true },
        });
        return fila.id;
      };

      const idDepto = new Map<string, string>();
      for (const d of plan.departamentos) idDepto.set(d.fuenteId, await sembrar(d, pais.id));
      for (const m of plan.municipios) {
        const padre = idDepto.get(m.parentFuenteId ?? "");
        if (!padre) throw new Error(`Departamento ${m.parentFuenteId} no sembrado para ${m.fuenteId}`);
        await sembrar(m, padre);
      }

      // Marcar (no borrar) lo que DANE ya no trae: vigente en BD pero no visto en este release.
      const retiradas = await tx.geoUnidad.updateMany({
        where: { fuente: "DANE_DIVIPOLA", validoHasta: null, vistaEnReleaseId: { not: release.id } },
        data: { validoHasta: ahora },
      });

      let casosEnlazados = 0;
      if (opciones.rellenarCasos ?? true) {
        // Un solo UPDATE, solo filas sin enlazar: seguro de repetir.
        casosEnlazados = await tx.$executeRaw`
          UPDATE "caso" c
          SET "geoUnidadId" = g."id"
          FROM "geo_unidad" g
          WHERE c."geoUnidadId" IS NULL AND g."legacyCodDane" = c."codMpio"`;
      }

      return {
        releaseId: release.id,
        departamentos: plan.departamentos.length,
        municipios: plan.municipios.length,
        retiradas: retiradas.count,
        casosEnlazados,
      };
    },
    { timeout: TIEMPO_MAX_TX_MS, maxWait: 10_000 },
  );
}
