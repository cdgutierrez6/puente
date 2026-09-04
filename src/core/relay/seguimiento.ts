import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { hashToken } from "../../lib/token";
import { baseAutorizaPii } from "../privacy/consentimiento";

/**
 * Resuelve el caso de una víctima a partir de su token de SEGUIMIENTO (magic-link). Autentica a la
 * víctima a NIVEL DE CASO sin cuenta: se busca por el hash del token (el crudo nunca se guarda).
 *
 * CICLO DE VIDA del token (un enlace filtrado no debe ser credencial eterna a PII):
 *  - EXPIRA con `caducaPiiAt` (el mismo TTL de la PII): pasado ese instante, deja de resolver aunque
 *    el cron de purga todavía no haya corrido.
 *  - MUERE al purgar: `piiPurgadoEn` != null → null (y la purga además nulifica el hash en la DB).
 *  - RESPETA el consentimiento: si el consentimiento del caso ya no autoriza el tratamiento
 *    (revocado/expirado), no resuelve — chequeado aquí explícitamente (no se depende del acoplamiento
 *    implícito consent.expiraEn = caducaPiiAt del intake).
 */
export interface CasoSeguimiento {
  id: string;
  prioridadNivel: string;
  estadoVerificacion: string;
}

export async function casoPorSeguimiento(
  tokenPlano: string,
  db: PrismaClient = prismaDefault,
  ahora: Date = new Date(),
): Promise<CasoSeguimiento | null> {
  const token = tokenPlano?.trim();
  if (!token) return null;
  const caso = await db.caso.findUnique({
    where: { seguimientoTokenHash: hashToken(token) },
    select: {
      id: true,
      prioridadNivel: true,
      estadoVerificacion: true,
      piiPurgadoEn: true,
      caducaPiiAt: true,
      baseLicitud: true,
      consentimiento: { select: { otorgadoEn: true, revocadoEn: true, expiraEn: true } },
    },
  });
  if (!caso) return null;
  if (caso.piiPurgadoEn) return null; // PII purgada → el enlace ya no es válido
  if (caso.caducaPiiAt && caso.caducaPiiAt <= ahora) return null; // el TTL venció → expira aunque el cron no haya corrido
  if (!baseAutorizaPii(caso.baseLicitud, caso.consentimiento, ahora)) return null; // consentimiento revocado/expirado
  return { id: caso.id, prioridadNivel: caso.prioridadNivel, estadoVerificacion: caso.estadoVerificacion };
}
