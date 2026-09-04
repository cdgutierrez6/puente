import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { hashToken } from "../../lib/token";

/**
 * Resuelve el caso de una víctima a partir de su token de SEGUIMIENTO (magic-link). Autentica a la
 * víctima a NIVEL DE CASO sin cuenta: se busca por el hash del token (el crudo nunca se guarda).
 * Las superficies de la víctima pasan el `casoId` resuelto al servicio de relay.
 */
export interface CasoSeguimiento {
  id: string;
  prioridadNivel: string;
  estadoVerificacion: string;
  piiPurgadoEn: Date | null;
}

export async function casoPorSeguimiento(
  tokenPlano: string,
  db: PrismaClient = prismaDefault,
): Promise<CasoSeguimiento | null> {
  const token = tokenPlano?.trim();
  if (!token) return null;
  return db.caso.findUnique({
    where: { seguimientoTokenHash: hashToken(token) },
    select: { id: true, prioridadNivel: true, estadoVerificacion: true, piiPurgadoEn: true },
  });
}
