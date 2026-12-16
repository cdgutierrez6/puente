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

/**
 * Contrato del documento: con v2 el layout raíz marca <html> con `data-ui="v2"`. Es la ÚNICA
 * fuente de verdad de ese atributo: lo escribe `app/layout.tsx`, el CSS v2 de `globals.css` cuelga
 * de él (`html[data-ui="v2"] ...`) y los E2E (`e2e/support/ui-version.ts`) lo reexportan para
 * comprobar que de verdad están ante v2. Si se renombra, hay que cambiar también el CSS (un test
 * de contraste lo lee) y por eso el valor está fijado aquí y no se repite como literal en el layout.
 */
export const ATRIBUTO_UI = "data-ui";
export const SELECTOR_UI_V2 = `html[${ATRIBUTO_UI}="v2"]`;
