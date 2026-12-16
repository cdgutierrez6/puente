/**
 * Única fuente de verdad de DE DÓNDE sale cada dato geográfico y BAJO QUÉ LICENCIA.
 *
 * Por qué centralizado: la regla de la tubería (informe 03, sección 1) es ingerir solo CC BY /
 * CC BY-SA / dominio público y llevar licencia + atribución POR FILA de la matriz. Si la licencia
 * viviera repartida en varios archivos, cambiarla en uno y olvidar otro sería un error legal
 * silencioso. Todo lo demás en scripts/geo/ importa de aquí.
 */

export type IdFuente = "geonames" | "dane-divipola";

export interface FuenteGeografica {
  readonly id: IdFuente;
  readonly nombre: string;
  /** Identificador SPDX de la licencia. */
  readonly licencia: string;
  /** Texto de crédito que debe acompañar a cualquier artefacto derivado. */
  readonly atribucion: string;
  /** Página donde se verificó la licencia (se re-verifica en cada corrida, ver verificarLicencias). */
  readonly urlLicencia: string;
  /** Fragmento que DEBE aparecer en esa página; si desaparece, la licencia pudo cambiar. */
  readonly huellaLicencia: RegExp;
}

export const GEONAMES: FuenteGeografica = {
  id: "geonames",
  nombre: "GeoNames",
  licencia: "CC-BY-4.0",
  atribucion: "Datos: GeoNames (https://www.geonames.org), licencia Creative Commons Atribución 4.0.",
  urlLicencia: "https://www.geonames.org/about.html",
  huellaLicencia: /Creative Commons Attribution 4\.0/i,
};

export const DANE_DIVIPOLA: FuenteGeografica = {
  id: "dane-divipola",
  nombre: "DANE - DIVIPOLA (Datos Abiertos Colombia)",
  licencia: "CC-BY-SA-4.0",
  atribucion:
    "Fuente: Departamento Administrativo Nacional de Estadística (DANE), DIVIPOLA, vía Datos Abiertos Colombia (datos.gov.co), licencia CC BY-SA 4.0.",
  urlLicencia: "https://www.datos.gov.co/api/views/gdxc-w37w.json",
  huellaLicencia: /by-sa\/4\.0/i,
};

export const FUENTES: readonly FuenteGeografica[] = [GEONAMES, DANE_DIVIPOLA];

/** Archivos de GeoNames que componen el snapshot (todos pequeños; los zips por país NO se bajan). */
export const BASE_GEONAMES = "https://download.geonames.org/export/dump/";
export const ARCHIVOS_GEONAMES = ["countryInfo.txt", "admin1CodesASCII.txt", "admin2Codes.txt"] as const;
export type ArchivoGeonames = (typeof ARCHIVOS_GEONAMES)[number];

export const URL_DANE_MUNICIPIOS = "https://www.datos.gov.co/resource/gdxc-w37w.json?$limit=2000";

/** Colombia sale de DANE aunque GeoNames también la traiga (informe 03, sección 0.2). */
export const PAISES_CON_FUENTE_OFICIAL: Readonly<Record<string, IdFuente>> = { CO: "dane-divipola" };

/** Un país con más filas de nivel 2 que esto se parte en un archivo por ADM1 (informe 03, sección 5). */
export const UMBRAL_SHARD_N2 = 1500;

/** Un snapshot más viejo que esto no pasa el gate de freshness (informe 03, sección 3.5). */
export const MAX_EDAD_SNAPSHOT_DIAS = 35;

/** Un país que cambia más que esto de nivel frente a la matriz previa dispara alerta de volumen. */
export const UMBRAL_CAMBIO_VOLUMEN = 0.05;

/**
 * PROVISIONAL: fracción mínima de unidades nivel-2 con padre válido para sugerir 3 selects.
 * El informe 03 (3.6, 8) dice que el umbral definitivo se fija con datos reales y con Cristian;
 * este valor solo ordena la matriz y NO autoriza a publicar un país.
 */
export const UMBRAL_PROVISIONAL_PADRE_VALIDO = 0.95;
