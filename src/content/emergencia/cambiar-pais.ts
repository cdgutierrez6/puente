/**
 * Cómo se rotula el número de Colombia donde la pantalla no sabe el país de la persona, y a dónde se
 * va a cambiarlo. Vive en `content` porque lo leen el shell, la portada, el mapa y /sos.
 */
export const ETIQUETA_EN_COLOMBIA = "en Colombia";
export const ENLACE_OTRO_PAIS = "¿Estás en otro país?";

/**
 * Marca de los enlaces que CAMBIAN de país: el propagador (`ConservarPais`) no les añade el país
 * actual, o quien elige "Colombia" volvería al país anterior.
 */
export const ATRIBUTO_CAMBIA_PAIS = "data-cambia-pais";

/** Sección de /sos con los demás países. */
export const ANCLA_FUERA_DE_COLOMBIA = "fuera-de-colombia";
/** Valor de `?elegir=` con el que /sos llega con esa sección ya abierta. */
export const ELEGIR_PAIS_PARAM = "pais";
export const RUTA_CAMBIAR_PAIS = `/sos?elegir=${ELEGIR_PAIS_PARAM}#${ANCLA_FUERA_DE_COLOMBIA}`;
