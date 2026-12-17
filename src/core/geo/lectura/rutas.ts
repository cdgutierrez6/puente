/**
 * Validación de los segmentos de URL de /api/geo y su traducción a ruta de archivo estático.
 *
 * Por qué es estricto: el segmento llega de internet y termina en una ruta de disco. Solo se acepta
 * una lista blanca de caracteres (nada de "." ni "/"), así que `../` es imposible por construcción,
 * y se valida ANTES de abrir ningún bucket del limitador (si no, rotar basura en la URL sembraría filas).
 */

const PAIS = /^[A-Z]{2}$/;
/** Código ADM1: DANE usa 2 dígitos; GeoNames, alfanumérico corto. Sin puntos ni separadores. */
const ADM1 = /^[A-Za-z0-9_-]{1,16}$/;
/** Versión: fecha o huella ("2026-12-15", "v1-ab12cd"). */
const VERSION = /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/;

/** País en mayúsculas o null si no es un ISO-3166 alfa-2 sintácticamente válido. */
export function normalizarPais(texto: string): string | null {
  const p = texto.toUpperCase();
  return PAIS.test(p) ? p : null;
}

export function esAdm1Valido(texto: string): boolean {
  return ADM1.test(texto);
}

export function esVersionValida(texto: string): boolean {
  return VERSION.test(texto) && !texto.includes("..");
}

/** Rutas RELATIVAS a `public/geo/` (misma fuente de verdad para el escritor y el lector). */
export const ARCHIVO_MANIFIESTO = "manifiesto.json";

export function archivoPais(version: string, pais: string): string {
  return `${version}/${pais}.json`;
}

export function archivoShard(version: string, pais: string, adm1: string): string {
  return `${version}/${pais}/${adm1}.json`;
}
