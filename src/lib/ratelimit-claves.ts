import { createHash } from "node:crypto";

/**
 * Higiene de las CLAVES del limitador de tasa.
 *
 * Por qué existe: cada clave nueva es una FILA en `rate_limit`. Si la clave se construye con un
 * valor que controla el atacante (token de la URL, email del formulario) sin validarlo antes, basta
 * rotar el valor para sembrar filas ilimitadas, y una clave de 1 MB se escribiría entera en la BD.
 * La regla es: PRIMERO se valida el formato en la ruta (y se responde sin tocar el limitador),
 * DESPUÉS se limita. Este módulo da el formato y el último cinturón.
 */

/**
 * Formato de un token de seguimiento: 32 bytes en base64url sin padding = exactamente 43 caracteres.
 * Lo producen `generarToken()` y `derivarTokenSeguimiento()` (token.ts); un test los ancla a esta
 * expresión para que un cambio de formato allí no deje la ruta rechazando enlaces legítimos.
 */
export const FORMATO_TOKEN_SEGUIMIENTO = /^[A-Za-z0-9_-]{43}$/;

export function esTokenSeguimientoValido(token: string): boolean {
  return FORMATO_TOKEN_SEGUIMIENTO.test(token);
}

/** Longitud máxima de una clave tal como se guarda; más larga se resume con SHA-256 (ver abajo). */
export const CLAVE_MAX_LONGITUD = 128;

/** Solo ASCII imprimible: ni saltos de línea ni caracteres de control en una clave de BD/log. */
const ASCII_IMPRIMIBLE = /^[\x21-\x7e]+$/;

/**
 * Último cinturón, aplicado por `consumirLimite` a TODA clave: una clave demasiado larga o con
 * caracteres raros se sustituye por `h:<sha256>` de la clave original. Es determinista (la misma
 * entrada cae siempre en el mismo bucket, así que no se pierde el límite) y de tamaño fijo, pero
 * NO acota el NÚMERO de buckets: eso lo hace validar el formato antes de limitar.
 */
export function acotarClave(clave: string): string {
  if (clave.length <= CLAVE_MAX_LONGITUD && ASCII_IMPRIMIBLE.test(clave)) return clave;
  return `h:${createHash("sha256").update(clave).digest("hex")}`;
}
