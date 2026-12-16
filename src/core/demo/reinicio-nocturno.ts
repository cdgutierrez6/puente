import { IncidenteRealActivoError, type ResumenDemo } from "./sembrar";

/**
 * Reinicio NOCTURNO del demo (lo invoca el cron `/api/cron/reinicio-demo`), con sus dependencias
 * inyectadas para probarlo sin BD ni entorno. La ruta solo cablea las reales.
 *
 * Por qué existe: el demo es público y cualquiera puede dejar casos o mensajes. Cada madrugada se
 * borra todo lo que dejaron los visitantes y se vuelve a sembrar lo de ejemplo, así que quien lo
 * abra mañana ve siempre el mismo recorrido y nada de lo escrito ayer sobrevive.
 *
 * Es una operación que BORRA casos: nunca existe fuera de PUENTE_MODO=demo (en piloto/producción
 * borraría casos de personas reales) y se detiene si hay un incidente real activo.
 */

export type ResultadoReinicioNocturno =
  | { estado: "no_disponible" } // no es modo demo
  | { estado: "sin_password" } // falta DEMO_COORD_PASSWORD: no se puede sembrar el coordinador de ejemplo
  | { estado: "incidente_real_activo" } // do-no-harm: no se toca nada
  | { estado: "fallo" }
  | { estado: "ok"; resumen: ResumenDemo & { casosEliminados: number } };

export interface DependenciasReinicioNocturno {
  esModoDemo: () => boolean;
  /** DEMO_COORD_PASSWORD o undefined si no está definida. */
  passwordDemo: () => string | undefined;
  restablecer: (passwordDemo: string) => Promise<ResumenDemo & { casosEliminados: number }>;
  alFallar: (err: unknown) => void;
}

export async function ejecutarReinicioNocturno(deps: DependenciasReinicioNocturno): Promise<ResultadoReinicioNocturno> {
  if (!deps.esModoDemo()) return { estado: "no_disponible" };

  const password = deps.passwordDemo();
  if (!password) return { estado: "sin_password" };

  try {
    return { estado: "ok", resumen: await deps.restablecer(password) };
  } catch (err) {
    if (err instanceof IncidenteRealActivoError) return { estado: "incidente_real_activo" };
    deps.alFallar(err);
    return { estado: "fallo" };
  }
}
