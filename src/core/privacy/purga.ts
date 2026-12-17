import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { purgarRelayDeCaso } from "../relay/cierre";

/**
 * Retención y revocación de PII (Ley 1581, finalidad y Art. 8).
 *
 * Anonimización = BORRAR `CasoContacto` (teléfono, dirección, texto crudo) y marcar
 * `caso.piiPurgadoEn`. El caso queda como dato AGREGADO (sin PII) para estadísticas; el reveal
 * ya rechaza casos con `piiPurgadoEn`. La ejecución periódica la dispara Vercel Cron vía
 * `core/mantenimiento` (GET /api/cron/purga).
 */

/**
 * Acota qué casos barre `purgarPiiVencida`. Sin alcance se barren TODOS los vencidos (el
 * comportamiento de siempre); el alcance existe para tests aislados y para que el cron procese
 * lotes reanudables sin pasar su presupuesto de tiempo.
 */
export interface AlcancePurga {
  /** Solo estos casos (siguen sujetos a estar vencidos y sin purgar). */
  casoIds?: string[];
  /** Solo los casos de este incidente. */
  incidenteId?: string;
  /** Máximo de casos a purgar en esta llamada (los más antiguos primero). */
  limite?: number;
}

/** Purga la PII de los casos cuyo TTL (`caducaPiiAt`) ya venció y no se han purgado. */
export async function purgarPiiVencida(
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
  alcance: AlcancePurga = {},
): Promise<number> {
  const vencidos = await db.caso.findMany({
    where: {
      caducaPiiAt: { lt: ahora },
      piiPurgadoEn: null,
      ...(alcance.casoIds ? { id: { in: alcance.casoIds } } : {}),
      ...(alcance.incidenteId ? { incidenteId: alcance.incidenteId } : {}),
    },
    select: { id: true },
    orderBy: { caducaPiiAt: "asc" },
    ...(alcance.limite ? { take: alcance.limite } : {}),
  });

  let purgados = 0;
  for (const c of vencidos) {
    await db.$transaction(async (tx) => {
      await tx.casoContacto.deleteMany({ where: { casoId: c.id } });
      await purgarRelayDeCaso(tx, c.id, ahora); // los mensajes del relay son PII → se borran también
      // Invalida el magic-link de seguimiento (deja de resolver el caso).
      await tx.caso.update({ where: { id: c.id }, data: { piiPurgadoEn: ahora, seguimientoTokenHash: null } });
    });
    purgados++;
  }
  return purgados;
}

/**
 * Revoca el consentimiento de un caso (Art. 8) y purga su PII de inmediato.
 * Idempotente: si ya estaba purgado, no falla.
 */
export async function revocarConsentimiento(
  casoId: string,
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
): Promise<void> {
  await db.$transaction(async (tx) => {
    await tx.consentimiento.updateMany({ where: { casoId }, data: { revocadoEn: ahora } });
    await tx.casoContacto.deleteMany({ where: { casoId } });
    await purgarRelayDeCaso(tx, casoId, ahora); // borra los mensajes del relay (PII) y expira sus sesiones
    await tx.caso.update({ where: { id: casoId }, data: { piiPurgadoEn: ahora, seguimientoTokenHash: null } });
  });
}
