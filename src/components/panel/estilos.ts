/**
 * Clases de los controles del panel. Una sola definición: todo botón mide al menos 44 px
 * (WCAG 2.5.5, y dedos con guantes o prisa) y el estado deshabilitado se ve igual en todos.
 */
const BASE =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60";

export const BOTON = {
  /** Acción principal de la tarjeta. */
  primario: `${BASE} bg-gray-900 text-white hover:bg-gray-700`,
  /** Confirma un avance positivo (verificar, completar). */
  exito: `${BASE} bg-emerald-800 text-white hover:bg-emerald-900`,
  secundario: `${BASE} border border-gray-400 bg-white text-gray-900 hover:bg-gray-50`,
  peligro: `${BASE} bg-red-800 text-white hover:bg-red-900`,
  /** Fila dentro de un menú desplegable: ancho completo, alineada a la izquierda. */
  menu: "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-medium text-gray-900 hover:bg-gray-100 disabled:opacity-60",
  menuPeligro:
    "flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-60",
} as const;

export type VarianteBoton = keyof typeof BOTON;

export const CAMPO =
  "mt-1 block min-h-11 w-full rounded-lg border border-gray-400 bg-white px-3 text-base text-gray-900";
