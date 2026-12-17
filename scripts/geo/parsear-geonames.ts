import type { PaisGeonames, ResultadoParseo, UnidadAdminGeonames } from "./tipos";

/**
 * Parsers puros de los volcados de GeoNames (texto separado por tabuladores).
 * Puros = reciben texto y devuelven datos; la red y el disco viven en descargar.ts. Así se
 * prueban con fixtures pequeños sin bajar nada.
 */

const RE_ISO2 = /^[A-Z]{2}$/;
const RE_ID = /^\d+$/;

function lineasDeDatos(texto: string): string[] {
  return texto.split(/\r?\n/).filter((l) => l.trim() !== "" && !l.startsWith("#"));
}

/** countryInfo.txt: columna 0 = ISO2, 4 = nombre, 16 = geonameid. */
export function parsearCountryInfo(texto: string): ResultadoParseo<PaisGeonames> {
  const filas: PaisGeonames[] = [];
  let descartadas = 0;
  for (const linea of lineasDeDatos(texto)) {
    const c = linea.split("\t");
    const [iso2, nombre, geonameId] = [c[0], c[4], c[16]];
    if (!iso2 || !RE_ISO2.test(iso2) || !nombre?.trim() || !geonameId || !RE_ID.test(geonameId)) {
      descartadas++;
      continue;
    }
    filas.push({ iso2, nombre: nombre.trim(), geonameId });
  }
  return { filas, descartadas };
}

function parsearAdmin(texto: string, patronCodigo: RegExp): ResultadoParseo<UnidadAdminGeonames> {
  const filas: UnidadAdminGeonames[] = [];
  let descartadas = 0;
  for (const linea of lineasDeDatos(texto)) {
    const [codigo, nombre, , geonameId] = linea.split("\t");
    if (!codigo || !patronCodigo.test(codigo) || !geonameId || !RE_ID.test(geonameId)) {
      descartadas++;
      continue;
    }
    // Un nombre vacío NO se descarta: se conserva para que el gate de completitud lo cuente.
    filas.push({ codigo, nombre: (nombre ?? "").trim(), geonameId });
  }
  return { filas, descartadas };
}

/** admin1CodesASCII.txt: "CO.34<TAB>nombre<TAB>ascii<TAB>geonameId". */
export function parsearAdmin1(texto: string): ResultadoParseo<UnidadAdminGeonames> {
  return parsearAdmin(texto, /^[A-Z]{2}\.[^.\s]+$/);
}

/** admin2Codes.txt: "CO.34.001<TAB>nombre<TAB>ascii<TAB>geonameId". */
export function parsearAdmin2(texto: string): ResultadoParseo<UnidadAdminGeonames> {
  return parsearAdmin(texto, /^[A-Z]{2}\.[^.\s]+\.[^.\s]+$/);
}

/** "CO.34.001" -> "CO"; "CO.34" -> "CO". */
export function paisDeCodigo(codigo: string): string {
  return codigo.split(".")[0];
}

/** "CO.34.001" -> "CO.34" (código del ADM1 padre). */
export function codigoPadreAdm1(codigoAdm2: string): string {
  return codigoAdm2.split(".").slice(0, 2).join(".");
}
