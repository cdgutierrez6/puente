/**
 * Textos que las acciones del panel devuelven a la UI. Viven aparte de `acciones.ts` porque Next
 * solo admite exportar funciones async desde un archivo "use server": una constante exportada
 * ahí rompe `next build`.
 */
export const MENSAJE_ERROR_GENERICO = "No se pudo completar la acción. Inténtalo de nuevo.";
export const MENSAJE_SIN_SESION = "Tu sesión ya no es válida. Vuelve a ingresar.";
export const MENSAJE_ROL_INSUFICIENTE = "No tienes permiso para esta acción.";
export const MENSAJE_ORG_NO_APROBADA = "Tu organización aún no está aprobada para operar el tablero.";
