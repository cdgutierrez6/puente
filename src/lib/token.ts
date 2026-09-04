import { randomBytes, createHash } from "node:crypto";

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
