import { PAIS_NO_ENCONTRADO_PARAM } from "../shell-v2/numero-del-shell";
import type { PaisActivo } from "../shell-v2/pais-activo";
import { OPCIONES_PAIS, PAIS_ATENDIDO, RESPUESTAS_INICIALES, type Respuestas } from "./respuestas";

/**
 * Puente entre el país del asistente, `?pais=` de la URL y el store del shell. PORQUÉ: el shell (barra
 * roja, aviso DEMO, pestaña "Llamar") lee el store `pais-activo.ts`, que el asistente publica en el
 * mismo efecto que escribe la URL (`useSearchParams` no refleja un `replaceState`). La URL queda para
 * recargar y compartir el enlace. Flujo en un solo sentido: estado -> store + URL; URL -> estado solo al montar.
 * Puro (sin React ni window) para probarlo sin navegador.
 */

/** Valor de `?pais=` para una respuesta; null = quitar el parámetro (Colombia es el caso por defecto). */
export function paisParamDeRespuesta(pais: Respuestas["pais"]): string | null {
  if (pais?.tipo === "opcion") return pais.codigo === PAIS_ATENDIDO ? null : pais.codigo.toUpperCase();
  return PAIS_NO_ENCONTRADO_PARAM;
}

/** Misma URL con `pais` puesto o quitado; conserva el resto de la query y el hash. */
export function urlConPais(href: string, paisParam: string | null): string {
  const url = new URL(href);
  if (paisParam) url.searchParams.set("pais", paisParam);
  else url.searchParams.delete("pais");
  return url.toString();
}

/**
 * Enlace al formulario escrito conservando el país elegido. PORQUÉ: es una navegación completa que
 * desmonta el asistente (y su store); sin `?pais=` en el destino, quien dijo estar en México volvía a ver
 * tel:123 como número local en la barra roja y en "Llamar". Devuelve ruta relativa (`/solicitar?...`).
 */
export function hrefConPais(hrefRelativo: string, pais: Respuestas["pais"]): string {
  const url = new URL(urlConPais(new URL(hrefRelativo, "http://puente.invalid").toString(), paisParamDeRespuesta(pais)));
  return `${url.pathname}${url.search}${url.hash}`;
}

/** País con el que arranca el asistente según `?pais=`. Desconocido o 'XX' => "No encuentro" (lo seguro). */
export function paisInicialDesdeParametro(param: string | null | undefined): Respuestas["pais"] {
  const codigo = param?.trim().toUpperCase();
  if (!codigo || codigo === PAIS_ATENDIDO) return RESPUESTAS_INICIALES.pais;
  const opcion = OPCIONES_PAIS.find((o) => o.codigo === codigo);
  if (opcion) return { tipo: "opcion", codigo: opcion.codigo, nombre: opcion.nombre };
  return { tipo: "no-encuentro", referencia: "" };
}

/** Lo mínimo de `window` que usa el sincronizador; se inyecta para probarlo sin navegador. */
export interface VentanaConHistorial {
  location: { href: string };
  history: { state: unknown; replaceState(estado: unknown, titulo: string, url: string): void };
}

/**
 * Escribe el país del asistente en `?pais=` (sin crear entrada de historial). Sirve para recargar y
 * compartir el enlace: quien abre `/solicitar?pais=MX` ve el número de México desde el servidor. NO es
 * lo que actualiza el shell en caliente: Next publica la URL nueva a `useSearchParams` en una
 * transición que no siempre llega, por eso `publicarPaisDelAsistente` también fija el store. Pasa
 * `history.state` para no pisar el estado interno del router de Next. Devuelve true si cambió la URL.
 */
export function sincronizarPaisEnUrl(pais: Respuestas["pais"], ventana: VentanaConHistorial): boolean {
  const actual = ventana.location.href;
  const destino = urlConPais(actual, paisParamDeRespuesta(pais));
  if (destino === actual) return false;
  ventana.history.replaceState(ventana.history.state, "", destino);
  return true;
}

/**
 * Efecto del asistente al cambiar de país: fija el store del shell (el que lo pinta en caliente) y
 * deja la URL coherente para recarga. `fijar` se inyecta para probarlo sin React ni jsdom.
 * `paisParamDeRespuesta` da null para Colombia: el store lo guarda como "Colombia fijada", distinto
 * de `undefined` ("nadie fijó país").
 */
export function publicarPaisDelAsistente(
  pais: Respuestas["pais"],
  ventana: VentanaConHistorial,
  fijar: (valor: PaisActivo) => void,
): void {
  fijar(paisParamDeRespuesta(pais));
  sincronizarPaisEnUrl(pais, ventana);
}

/** Al desmontar el asistente: suelta el país para que no quede uno viejo al salir de /solicitar. */
export function retirarPaisDelAsistente(fijar: (valor: PaisActivo) => void): void {
  fijar(undefined);
}
