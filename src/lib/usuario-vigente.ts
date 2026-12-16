import type { PrismaClient, Rol } from "@prisma/client";
import { auth } from "./auth";
import { prisma as prismaDefault } from "./db";
import { log } from "./log";
import { rolSuficiente } from "../core/organizaciones/permisos";

/**
 * La BD manda sobre el JWT.
 *
 * El JWT de Auth.js es válido hasta que vence y no se puede revocar. Si rol, organización o
 * suspensión se leyeran de él, suspender a alguien o degradarlo no surtiría efecto hasta que venza
 * el token (hasta 10 h: `SESION_MAX_AGE_SEGUNDOS`). Por eso todo punto que autoriza bajo /panel y
 * /api/panel (layout, páginas, guards, server actions, route handlers) pasa por aquí: el token solo
 * dice QUIÉN es el usuario (`sub`); lo que PUEDE hacer se lee fresco. Es una lectura por clave
 * primaria (~ms) y estas rutas ya tocan la BD.
 *
 * La cobertura NO se confía a la memoria: `src/test/invariantes/sesion-panel.test.ts` falla si un
 * archivo bajo `src/app/panel` o `src/app/api/panel` llama `auth()` fuera de su lista permitida.
 * Límite conocido: el proxy (edge) sí decide con el JWT, y el logout/suspensión no invalida el
 * token en sí; ver docs/DEUDA.md.
 */

export interface UsuarioVigente {
  id: string;
  rol: Rol;
  organizacionId: string | null;
}

type DbUsuarios = Pick<PrismaClient, "user">;

/**
 * Estado actual del usuario, o `null` si no existe o está suspendido. Falla CERRADO: ambos casos
 * son indistinguibles para el llamador a propósito (no se filtra si la cuenta existe).
 */
export async function usuarioVigente(id: string, db: DbUsuarios = prismaDefault): Promise<UsuarioVigente | null> {
  if (!id) return null;
  const fila = await db.user.findUnique({
    where: { id },
    select: { id: true, rol: true, organizacionId: true, suspendidoEn: true },
  });
  if (!fila || fila.suspendidoEn !== null) return null;
  return { id: fila.id, rol: fila.rol, organizacionId: fila.organizacionId };
}

interface Dependencias {
  sesion: () => Promise<{ user?: { id?: string | null } | null } | null>;
  db: DbUsuarios;
}

/**
 * Sesión → usuario vigente, en un paso. `null` = sin sesión válida (anónimo, cuenta suspendida,
 * usuario borrado o BD inaccesible). Si la BD falla se deniega y se registra: no se puede
 * comprobar la suspensión, así que no se concede acceso (A10, fail-closed).
 */
export async function sesionVigente(
  deps: Dependencias = { sesion: () => auth(), db: prismaDefault },
): Promise<UsuarioVigente | null> {
  const session = await deps.sesion();
  const id = session?.user?.id;
  if (!id) return null;
  try {
    return await usuarioVigente(id, deps.db);
  } catch (err) {
    log.error("auth.usuario_vigente_fallo", { err });
    return null;
  }
}

/**
 * Operador del panel (rol >= VOLUNTARIO) con estado fresco de la BD, o `null`. Es el guard de los
 * route handlers `/api/panel/*`: una sola definición de "quién puede entrar", para que ninguna
 * ruta nueva vuelva a leer el rol del JWT (un suspendido o degradado seguiría operando hasta
 * que venza el token). Falla CERRADO: anónimo, suspendido, borrado, PUBLICO o BD caída → `null`.
 */
export async function operadorVigente(deps?: Dependencias): Promise<UsuarioVigente | null> {
  const usuario = await sesionVigente(deps);
  return usuario && rolSuficiente(usuario.rol, "VOLUNTARIO") ? usuario : null;
}
