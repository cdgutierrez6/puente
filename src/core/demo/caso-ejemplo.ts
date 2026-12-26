/**
 * Caso de ejemplo de la demo. Va aparte de `constantes.ts` (que importa `node:crypto`) para que
 * también lo puedan enlazar componentes de cliente, como el asistente de /solicitar.
 */

/**
 * Token de seguimiento del caso de ejemplo, el del recorrido /demo: se puede escribir en su hilo para
 * ver el ida y vuelta entre el panel y el enlace. Solo abre un caso ficticio. En BD solo vive su
 * sha256, igual que un token real.
 */
export const TOKEN_SEGUIMIENTO_DEMO = "demo-seguimiento-ejemplo-sin-datos-reales-1";

/**
 * ALIAS de solo lectura del mismo caso, para los enlaces que ve cualquiera (portada, /solicitar):
 * publica solo los mensajes sembrados y no recibe escrituras. No existe en la BD (el servidor lo
 * resuelve a `TOKEN_SEGUIMIENTO_DEMO`). Tiene el formato de un token real (43 caracteres).
 */
export const TOKEN_EJEMPLO_SOLO_LECTURA = "demo-seguimiento-ejemplo-solo-lectura-00001";

export const RUTA_CASO_EJEMPLO = `/seguimiento/${TOKEN_EJEMPLO_SOLO_LECTURA}`;

/**
 * FUENTE ÚNICA de qué caso abre el enlace de una URL y con qué permisos. La pantalla y la API la
 * usan: un token que no es el alias se resuelve a sí mismo, con lectura y escritura.
 */
export function resolverEnlaceSeguimiento(token: string): { tokenDelCaso: string; soloLectura: boolean } {
  const soloLectura = token === TOKEN_EJEMPLO_SOLO_LECTURA;
  return { tokenDelCaso: soloLectura ? TOKEN_SEGUIMIENTO_DEMO : token, soloLectura };
}

export const AVISO_EJEMPLO_SOLO_LECTURA =
  "Este es un caso de ejemplo de solo lectura. Puedes probar a responder: no se envía ni se guarda.";

export const AVISO_RESPUESTA_DE_PRUEBA = "Solo tú ves esto: es una prueba, no se envió ni se guardó.";

/** Mismo texto en la portada y en /solicitar. Solo se muestra en modo demo: fuera no existe el caso. */
export const ENLACE_CASO_EJEMPLO = "Ver un caso de ejemplo ya en seguimiento";
