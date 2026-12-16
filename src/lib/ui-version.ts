import { getServerEnv, type VersionUi } from "./env";

export type { VersionUi } from "./env";

/**
 * Versión de la interfaz del despliegue (PUENTE_UI). La variable la valida y posee `env.ts`;
 * aquí solo se expone en la forma que usa el resto de la app, igual que `modo.ts` con PUENTE_MODO.
 *
 * Por qué una bandera de despliegue y no de usuario: v1 y v2 conviven mientras el rediseño se
 * termina, y v1 sigue siendo el default hasta que se decida lo contrario (nada existente se quita).
 */
export function versionUi(): VersionUi {
  return getServerEnv().PUENTE_UI;
}

/** true cuando el despliegue sirve el rediseño. Todo cambio visual v2 debe colgar de aquí. */
export function esUiV2(): boolean {
  return versionUi() === "v2";
}
