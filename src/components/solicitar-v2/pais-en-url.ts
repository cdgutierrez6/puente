import { PAIS_NO_ENCONTRADO_PARAM } from "../shell-v2/numero-del-shell";
import { OPCIONES_PAIS, PAIS_ATENDIDO, RESPUESTAS_INICIALES, type Respuestas } from "./respuestas";

/**
 * Puente entre el país del asistente y `?pais=` de la URL. PORQUÉ: el shell (barra roja, aviso DEMO,
 * pestaña "Llamar") lee la URL, no el estado del asistente; reflejar el país allí hace que ambos
 * digan el mismo número. Flujo en un solo sentido: estado -> URL; URL -> estado solo al montar.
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
 * Escribe el país del asistente en `?pais=` (sin crear entrada de historial). Es el arreglo real de
 * D1: sin esto el shell sigue ofreciendo el 123 con otro país elegido. Pasa `history.state` para no
 * pisar el estado interno del router de Next. Devuelve true si cambió la URL.
 * Ventana conocida: el router publica la URL nueva a `useSearchParams` en una transición de React,
 * así que el shell puede ir un instante por detrás del asistente; el wizard además re-sincroniza si
 * la URL pierde el parámetro (p. ej. el enlace "Pedir ayuda").
 */
export function sincronizarPaisEnUrl(pais: Respuestas["pais"], ventana: VentanaConHistorial): boolean {
  const actual = ventana.location.href;
  const destino = urlConPais(actual, paisParamDeRespuesta(pais));
  if (destino === actual) return false;
  ventana.history.replaceState(ventana.history.state, "", destino);
  return true;
}
