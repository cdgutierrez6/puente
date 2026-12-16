/**
 * Elección de la vista inicial del mapa según la conexión de quien lo abre.
 *
 * Por qué: el mapa trae MapLibre y los fondos (tiles); con señal mala puede no abrir nunca,
 * mientras la lista de zonas ya contiene TODA la información. Con señal lenta o con "ahorrar datos"
 * se empieza por la lista y el mapa queda a un toque, sin descargarse hasta que se pide.
 *
 * Funciones puras: reciben lo que dice el navegador (`navigator.connection`) para poder probarlas.
 */

export type VistaMapa = "mapa" | "lista";

/** Subconjunto de la Network Information API que usamos (no existe en Safari/Firefox: puede faltar). */
export interface ConexionNavegador {
  saveData?: boolean;
  effectiveType?: string;
}

/** Tipos efectivos que se consideran lentos. 3g se incluye: bajar el mapa ahí es lo que más se tarda. */
const TIPOS_LENTOS: readonly string[] = ["slow-2g", "2g", "3g"];

export function esConexionLenta(conexion: ConexionNavegador | null | undefined): boolean {
  if (!conexion) return false; // sin dato no se asume lentitud: se ofrece el mapa y el conmutador sigue ahí
  if (conexion.saveData === true) return true;
  return conexion.effectiveType !== undefined && TIPOS_LENTOS.includes(conexion.effectiveType);
}

export function vistaInicial(conexion: ConexionNavegador | null | undefined): VistaMapa {
  return esConexionLenta(conexion) ? "lista" : "mapa";
}

/** Lee la conexión del navegador; `undefined` en servidor o si el navegador no la expone. */
export function leerConexion(): ConexionNavegador | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: ConexionNavegador }).connection;
}
