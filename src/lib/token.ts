import { randomBytes, createHash, createHmac } from "node:crypto";

/**
 * Tokens opacos para magic-links (seguimiento de la víctima, etc.).
 * El token CRUDO solo viaja en la URL; en la base se guarda únicamente su hash.
 */

/** Token impredecible de 256 bits en base64url (URL-safe, sin padding). */
export function generarToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Hash de almacenamiento (sha256 hex). Determinista → permite buscar por token en la DB. */
export function hashToken(plano: string): string {
  return createHash("sha256").update(plano).digest("hex");
}

/**
 * Separación de dominio del HMAC: si mañana AUTH_SECRET firma otra cosa con el mismo mensaje,
 * un valor de aquí nunca podrá confundirse con uno de allá.
 */
const DOMINIO_TOKEN_IDEMPOTENTE = "puente:seguimiento-idempotente:v1:";

/** Menos de esto no es un secreto: derivar con una clave trivial regalaría tokens adivinables. */
const MIN_SECRETO_DERIVACION = 16;

/**
 * Token de seguimiento DETERMINISTA para un reintento idempotente: HMAC-SHA256(secreto,
 * dominio + clave de idempotencia), en base64url (256 bits, mismo formato que `generarToken`).
 *
 * Por qué existe: la respuesta idempotente guardada no puede contener el token en claro (en la BD
 * solo vive su hash), así que un reintento tras una respuesta perdida dejaba a la víctima sin
 * enlace. Derivándolo del secreto del servidor, el reintento lo RECONSTRUYE sin persistirlo.
 *
 * Modelo de seguridad: quien no conoce `secreto` no puede calcularlo, ni siquiera conociendo la
 * clave de idempotencia; y la clave la elige el cliente con ≥128 bits, así que tampoco se adivina.
 * Consecuencia operativa: ROTAR AUTH_SECRET invalida los tokens de seguimiento emitidos con este
 * método (el hash guardado ya no coincide con el recalculado).
 */
export function derivarTokenSeguimiento(claveIdempotencia: string, secreto: string): string {
  if (secreto.length < MIN_SECRETO_DERIVACION) {
    throw new Error("derivarTokenSeguimiento: el secreto es demasiado corto.");
  }
  return createHmac("sha256", secreto)
    .update(DOMINIO_TOKEN_IDEMPOTENTE + claveIdempotencia)
    .digest("base64url");
}
