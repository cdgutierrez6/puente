// @ts-check
/**
 * Normalización de siglas y números para la VOZ. Pura. Los subtítulos NO la usan: conservan el texto
 * original ("AGPL"), solo cambia lo que el sintetizador pronuncia ("A G P L").
 */
import { SIGLAS_VOZ } from "./config.mjs";

const escaparRegex = (/** @type {string} */ t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Sustituye cada sigla de la tabla por su lectura. Solo palabras completas (no toca "AGPLx" ni "1230")
 * y distingue mayúsculas (la palabra "sos" en minúscula no es la sigla).
 * @param {string} texto
 * @param {Record<string, string>} [tabla]
 */
export function normalizarParaVoz(texto, tabla = SIGLAS_VOZ) {
  // Más largas primero: "AGPL-3.0" debe ganarle a "AGPL".
  const claves = Object.keys(tabla).sort((a, b) => b.length - a.length);
  if (!claves.length) return texto;
  // Contorno: ni letra/dígito pegado, ni "$" antes, ni separador numérico ("1.123", "123.000", "144,5"):
  // un número con miles o decimales es una cifra, no el número de emergencias. El punto final de oración
  // ("llama al 123.") sí es contorno válido porque no le sigue un dígito.
  const patron = new RegExp(`(?<![\\p{L}\\p{N}$]|\\d[.,])(${claves.map(escaparRegex).join("|")})(?![\\p{L}\\p{N}]|[.,]\\d)`, "gu");
  return texto.replace(patron, (m) => tabla[m]);
}
