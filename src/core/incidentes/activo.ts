import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";

/**
 * FUENTE ÚNICA del "incidente activo" — usada por el intake, el índice de zona y el aviso de
 * simulacro. Antes cada uno resolvía la misma regla por separado (riesgo de deriva): el más
 * reciente no cerrado. Centralizarlo evita que el intake y el banner discrepen.
 *
 * INVARIANTE de negocio (do-no-harm): no debe haber a la vez un incidente REAL y uno SIMULACRO
 * activos — un caso real no puede caer en un simulacro. La gestión de incidentes (crear/activar/
 * cerrar) debe cerrar el simulacro antes de abrir uno real; la authz de esa gestión es DEUDA.
 */
export interface IncidenteActivo {
  id: string;
  fase: "AGUDA" | "RECUPERACION" | "CERRADO";
  esSimulacro: boolean;
  nombre: string;
}

export async function getIncidenteActivo(
  db: PrismaClient = prismaDefault,
): Promise<IncidenteActivo | null> {
  const inc = await db.incidente.findFirst({
    where: { fase: { not: "CERRADO" } },
    orderBy: { iniciadoEn: "desc" },
    select: { id: true, fase: true, esSimulacro: true, nombre: true },
  });
  return inc as IncidenteActivo | null;
}
