import type { Rol } from "@prisma/client";
import type { ResultadoAccion } from "@/app/panel/acciones";
import { rolSuficiente } from "@/core/organizaciones/permisos";

/**
 * Lógica de "Reiniciar demo", con sus dependencias inyectadas para probarla sin BD ni sesión.
 * La server action (acciones-demo.ts) solo cablea las dependencias reales.
 *
 * Es una operación que BORRA casos: por eso falla cerrado en cada capa y nunca existe fuera de
 * PUENTE_MODO=demo (en piloto/producción borraría casos de personas reales).
 */

export const MENSAJE_REINICIO_NO_DISPONIBLE = "Reiniciar solo está disponible en una instalación sin datos reales.";
export const MENSAJE_REINICIO_SIN_PERMISO = "Solo un coordinador puede reiniciar los datos ficticios.";
export const MENSAJE_REINICIO_RECIENTE = "Los datos ficticios se reiniciaron hace poco. Espera unos minutos antes de volver a hacerlo.";
export const MENSAJE_REINICIO_FALLO = "No se pudieron reiniciar los datos ficticios. Inténtalo de nuevo.";

export interface DependenciasReinicio {
  esModoDemo: () => boolean;
  usuario: () => Promise<{ rol: Rol } | null>;
  /** true si hay cupo. Debe fallar cerrado (false) si el limitador no responde. */
  hayCupo: () => Promise<boolean>;
  /** Contraseña del coordinador de ejemplo (DEMO_COORD_PASSWORD) o undefined si no está definida. */
  passwordDemo: () => string | undefined;
  restablecer: (passwordDemo: string) => Promise<void>;
  alFallar: (err: unknown) => void;
}

export async function ejecutarReinicioDemo(deps: DependenciasReinicio): Promise<ResultadoAccion> {
  if (!deps.esModoDemo()) return { ok: false, error: MENSAJE_REINICIO_NO_DISPONIBLE };

  const usuario = await deps.usuario();
  if (!usuario || !rolSuficiente(usuario.rol, "COORDINADOR")) return { ok: false, error: MENSAJE_REINICIO_SIN_PERMISO };

  // El cupo se consume ANTES del trabajo caro: el reseteo borra y vuelve a sembrar ~40 casos.
  if (!(await deps.hayCupo())) return { ok: false, error: MENSAJE_REINICIO_RECIENTE };

  const password = deps.passwordDemo();
  if (!password) {
    deps.alFallar(new Error("DEMO_COORD_PASSWORD no está definida"));
    return { ok: false, error: MENSAJE_REINICIO_NO_DISPONIBLE };
  }

  try {
    await deps.restablecer(password);
  } catch (err) {
    deps.alFallar(err);
    return { ok: false, error: MENSAJE_REINICIO_FALLO };
  }
  return { ok: true };
}
