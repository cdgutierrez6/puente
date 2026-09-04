import type { Prisma } from "@prisma/client";

/**
 * Cierre y purga del relay, usables DENTRO de la $transaction del llamador (coordinación, vetting,
 * purga). El cierre es tidiness + defensa en profundidad (la vigencia recalculada ya neutraliza una
 * sesión huérfana); la PURGA sí es obligatoria: el cuerpo de RelayMessage es texto libre = PII y
 * debe borrarse con el resto de la PII del caso (Ley 1581, minimización).
 */

/** Cierra (CERRADA) las sesiones ABIERTAS de un reclamo. Idempotente. */
export async function cerrarSesionesDeReclamo(
  tx: Prisma.TransactionClient,
  reclamoId: string,
  motivo: string,
  ahora: Date,
): Promise<void> {
  await tx.relaySession.updateMany({
    where: { reclamoId, estado: "ABIERTA" },
    data: { estado: "CERRADA", cerradaEn: ahora, motivoCierre: motivo },
  });
}

/** Cierra las sesiones ABIERTAS de una organización (p.ej. al revocarla). */
export async function cerrarSesionesDeOrg(
  tx: Prisma.TransactionClient,
  organizacionId: string,
  motivo: string,
  ahora: Date,
): Promise<void> {
  await tx.relaySession.updateMany({
    where: { organizacionId, estado: "ABIERTA" },
    data: { estado: "CERRADA", cerradaEn: ahora, motivoCierre: motivo },
  });
}

/** Cierra las sesiones ABIERTAS de cualquier reclamo de un item (p.ej. al descartar el item). */
export async function cerrarSesionesDeItem(
  tx: Prisma.TransactionClient,
  itemId: string,
  motivo: string,
  ahora: Date,
): Promise<void> {
  await tx.relaySession.updateMany({
    where: { reclamo: { itemId }, estado: "ABIERTA" },
    data: { estado: "CERRADA", cerradaEn: ahora, motivoCierre: motivo },
  });
}

/**
 * Purga el relay de un caso: BORRA los mensajes (contienen PII de texto libre) y EXPIRA sus sesiones.
 * Se llama en la misma transacción que borra CasoContacto (purga por TTL o revocación).
 */
export async function purgarRelayDeCaso(
  tx: Prisma.TransactionClient,
  casoId: string,
  ahora: Date,
): Promise<void> {
  const sesiones = await tx.relaySession.findMany({ where: { casoId }, select: { id: true } });
  if (sesiones.length === 0) return;
  const ids = sesiones.map((s) => s.id);
  await tx.relayMessage.deleteMany({ where: { sessionId: { in: ids } } });
  await tx.relaySession.updateMany({
    where: { id: { in: ids }, estado: { not: "EXPIRADA" } },
    data: { estado: "EXPIRADA", cerradaEn: ahora, motivoCierre: "PII purgada" },
  });
}
