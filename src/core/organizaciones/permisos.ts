import type { PrismaClient, Rol } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { orgAprobada } from "./aprobacion";

/**
 * Permisos de operación del panel — FUENTE ÚNICA de la regla "quién puede operar".
 * La usan tanto las server actions (acciones.ts) como los Server Components (panel/page.tsx),
 * para que la UI y el servidor NUNCA deriven (la regla vive en un solo lugar).
 * AUTORIZACIÓN FALLA CERRADO en todos los caminos.
 */

export interface ActorPanel {
  rol: Rol;
  organizacionId: string | null;
}

const RANGO: Record<Rol, number> = { PUBLICO: 0, VOLUNTARIO: 1, COORDINADOR: 2, ADMIN: 3 };

/**
 * ¿El rol alcanza el mínimo exigido? Falla CERRADO: un rol ausente/desconocido (JWT viejo o
 * malformado) NO pasa. Pura y testeable — protege el invariante frágil `undefined < n === false`
 * (si esto se "simplifica" a `RANGO[rol] < RANGO[min]`, un rol desconocido pasaría = fail-open).
 */
export function rolSuficiente(rol: Rol | null | undefined, rolMin: Rol): boolean {
  const rango = rol == null ? undefined : RANGO[rol];
  return rango !== undefined && rango >= RANGO[rolMin];
}

/** Rol con acceso total a coordinación (no depende de aprobación de org). */
export function esPrivilegiado(rol: Rol): boolean {
  return rol === "COORDINADOR" || rol === "ADMIN";
}

/**
 * ¿El actor puede OPERAR (reclamar, descartar, ver contacto)? Coordinador/admin siempre;
 * un voluntario sólo si su organización está aprobada (nivel > NO_VERIFICADA). Falla CERRADO:
 * sin org o con org no encontrada → false.
 */
export async function puedeOperar(
  user: ActorPanel,
  db: PrismaClient = prismaDefault,
): Promise<boolean> {
  if (esPrivilegiado(user.rol)) return true;
  if (!user.organizacionId) return false;
  const org = await db.organizacion.findUnique({
    where: { id: user.organizacionId },
    select: { nivelVerificacion: true },
  });
  return org != null && orgAprobada(org.nivelVerificacion);
}
