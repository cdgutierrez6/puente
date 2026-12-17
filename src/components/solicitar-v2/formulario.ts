/**
 * Qué formulario muestra /solicitar. Función pura: la página (servidor) solo le pasa la bandera y
 * el parámetro de la URL, y los tests cubren todas las combinaciones.
 *
 * Por qué un parámetro y no otra ruta: "Escribir en vez de elegir" tiene que abrir el formulario v1
 * SIN quitar nada (REGLA #6.0) y sin duplicar la página. Con v1 como versión de la interfaz el
 * parámetro no hace nada: ya es el formulario escrito.
 */
export type FormularioSolicitud = "asistente" | "escrito";

export const PARAM_FORMULARIO = "modo";
export const VALOR_FORMULARIO_ESCRITO = "escribir";

/** Enlace del asistente al formulario escrito. Una sola fuente de verdad para página y asistente. */
export const HREF_FORMULARIO_ESCRITO = `/solicitar?${PARAM_FORMULARIO}=${VALOR_FORMULARIO_ESCRITO}`;
export const HREF_ASISTENTE = "/solicitar";

export function elegirFormulario(
  uiV2: boolean,
  param: string | string[] | undefined,
): FormularioSolicitud {
  if (!uiV2) return "escrito";
  const valor = Array.isArray(param) ? param[0] : param;
  return valor === VALOR_FORMULARIO_ESCRITO ? "escrito" : "asistente";
}
