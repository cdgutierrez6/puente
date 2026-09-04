import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { purgarRelayDeCaso } from "../relay/cierre";

/**
 * Retención y revocación de PII (Ley 1581, finalidad y Art. 8).
 *
 * Anonimización = BORRAR `CasoContacto` (teléfono, dirección, texto crudo) y marcar
 * `caso.piiPurgadoEn`. El caso queda como dato AGREGADO (sin PII) para estadísticas; el reveal
 * ya rechaza casos con `piiPurgadoEn`. La ejecución periódica (cron/job) es infra pendiente
 * (docs/DEUDA.md), pero la lógica es real y testeada.
 */

/** Purga la PII de todos los casos cuyo TTL (`caducaPiiAt`) ya venció y no se han purgado. */
export async function purgarPiiVencida(
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
): Promise<number> {
  const vencidos = await db.caso.findMany({
    where: { caducaPiiAt: { lt: ahora }, piiPurgadoEn: null },
    select: { id: true },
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
