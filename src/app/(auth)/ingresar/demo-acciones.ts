"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { getServerEnv } from "@/lib/env";
import { esModoDemo } from "@/lib/modo";
import { log } from "@/lib/log";
import { EMAIL_COORDINADOR_DEMO } from "@/core/demo/constantes";
import type { ResultadoAccion } from "@/app/panel/acciones";

/**
 * "Entrar como coordinador de ejemplo" (paso 3 del recorrido demo).
 *
 * Seguridad, de mayor a menor peso:
 *  1. SOLO existe con PUENTE_MODO=demo. En piloto/producción responde error SIN tocar la
 *     contraseña ni Auth.js: esta acción es una puerta de servicio y no puede quedar abierta
 *     donde hay casos reales.
 *  2. Las credenciales nunca viajan por el cliente: el email es una constante del servidor y la
 *     contraseña sale de DEMO_COORD_PASSWORD (env). La acción no recibe parámetros.
 *  3. Pasa por el login normal (`signIn` → authorize), así conserva el rate-limit por IP/email
 *     y el anti-timing; no hay un camino paralelo que emita sesiones.
 *  4. El usuario demo es un COORDINADOR de la org BASICA de ejemplo (nunca VERIFICADA_ALTA): ve
 *     solo datos ficticios y, aun siendo coordinador, su org no tiene contacto directo.
 */

const ERROR_NO_DISPONIBLE = "El acceso de ejemplo no está disponible.";
const ERROR_ENTRADA = "No se pudo entrar como coordinador de ejemplo. Inténtalo de nuevo.";

/** Éxito = redirección a /panel (Next la lanza); por eso `ok: true` nunca se devuelve. */
export async function entrarComoDemo(): Promise<ResultadoAccion> {
  if (!esModoDemo()) return { ok: false, error: ERROR_NO_DISPONIBLE };

  const password = getServerEnv().DEMO_COORD_PASSWORD;
  if (!password) {
    log.error("demo.entrar_sin_password");
    return { ok: false, error: ERROR_NO_DISPONIBLE };
  }

  try {
    await signIn("credentials", { email: EMAIL_COORDINADOR_DEMO, password, redirectTo: "/panel" });
  } catch (err) {
    if (err instanceof AuthError) {
      log.warn("demo.entrar_rechazado", { tipo: err.type });
      return { ok: false, error: ERROR_ENTRADA };
    }
    throw err; // el redirect de éxito (y errores reales) deben seguir su camino
  }
  return { ok: true };
}
