/**
 * Caso de ejemplo de la demo. Va aparte de `constantes.ts` (que importa `node:crypto`) para que
 * también lo puedan enlazar componentes de cliente, como el asistente de /solicitar.
 */

/**
 * Token de seguimiento del caso de ejemplo para recorrer la vista de la víctima. Es público a
 * propósito (el recorrido de 60 s enlaza a él) y solo abre un caso ficticio. En BD solo vive su
 * sha256, igual que un token real.
 */
export const TOKEN_SEGUIMIENTO_DEMO = "demo-seguimiento-ejemplo-sin-datos-reales-1";

export const RUTA_CASO_EJEMPLO = `/seguimiento/${TOKEN_SEGUIMIENTO_DEMO}`;

export const esCasoEjemplo = (token: string): boolean => token === TOKEN_SEGUIMIENTO_DEMO;

/**
 * El enlace del caso de ejemplo es público (sale en la portada): todo lo que se guardara en su hilo
 * lo vería cualquiera. Por eso es de SOLO LECTURA y responder es una prueba que no sale del navegador.
 */
export const AVISO_EJEMPLO_SOLO_LECTURA =
  "Este es un caso de ejemplo de solo lectura. Puedes probar a responder: no se envía ni se guarda.";

export const AVISO_RESPUESTA_DE_PRUEBA = "Solo tú ves esto: es una prueba, no se envió ni se guardó.";

/** Mismo texto en la portada y en /solicitar. Solo se muestra en modo demo: fuera no existe el caso. */
export const ENLACE_CASO_EJEMPLO = "Ver un caso de ejemplo ya en seguimiento";
