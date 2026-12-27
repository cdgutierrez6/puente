/**
 * Forma de un token de seguimiento: 32 bytes en base64url sin padding = exactamente 43 caracteres.
 * Lo producen `generarToken()` y `derivarTokenSeguimiento()` (token.ts); un test los ancla a esta
 * expresión para que un cambio de formato allí no deje la ruta rechazando enlaces legítimos.
 *
 * Vive sin dependencias de Node para que la entrada de `/seguimiento` (navegador) use la misma regla.
 */
export const FORMATO_TOKEN_SEGUIMIENTO = /^[A-Za-z0-9_-]{43}$/;

export function esTokenSeguimientoValido(token: string): boolean {
  return FORMATO_TOKEN_SEGUIMIENTO.test(token);
}
