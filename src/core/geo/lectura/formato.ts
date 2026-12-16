/**
 * Formato PÚBLICO y estático de la lectura geográfica (T3.3).
 *
 * Por qué existe: el cliente necesita elegir "dónde estoy" (país → departamento → municipio) SIN
 * mandar coordenadas a ningún servicio externo (la geocodificación externa está prohibida para
 * coordenadas de SOS). Por eso la lista viaja como JSON estático, versionado y cacheable, y el
 * navegador la filtra localmente.
 *
 * Formato compacto a propósito: una fila es `[codigoLocal, nombre]` (~22 bytes). Sin lat/lng ni
 * población: duplicarían el tamaño y esta lectura solo sirve para ELEGIR una unidad por nombre.
 * Si un cliente necesita centroides, es otra lectura con su propio presupuesto de bytes.
 */

/** Versión del FORMATO (no de los datos). Si cambia la forma de los JSON, sube este número. */
export const FORMATO_GEO = 1 as const;

/**
 * Un país con más filas ADM2 que esto se parte en un archivo por ADM1. Colombia (~1.120
 * municipios) queda en un solo archivo; países grandes no obligan a bajar megas con mala señal.
 */
export const UMBRAL_SHARDS = 1500;

/** Presupuesto de bytes crudos por archivo cuando el país NO se parte (informe 03: Colombia <=~30 KB). */
export const PRESUPUESTO_BYTES_ARCHIVO = 30 * 1024;

/** `[codigoLocal, nombre]`. El código se interpreta dentro de su grupo (ADM1). */
export type FilaGeo = readonly [codigo: string, nombre: string];

/** Departamento / región (nivel 1) tal como se lista en el archivo del país. */
export interface Adm1Publico {
  readonly codigo: string;
  readonly nombre: string;
  /** Cantidad de unidades de nivel 2 que contiene (para que el cliente sepa si vale la pena pedir el shard). */
  readonly total: number;
}

interface CabeceraArchivo {
  readonly formato: typeof FORMATO_GEO;
  readonly version: string;
  readonly pais: string;
}

/** Archivo de un país que cabe entero: ADM1 + sus ADM2 agrupados por código ADM1. */
export interface ArchivoPaisCompleto extends CabeceraArchivo {
  readonly particionado: false;
  readonly adm1: readonly Adm1Publico[];
  readonly grupos: Readonly<Record<string, readonly FilaGeo[]>>;
}

/** Archivo de un país grande: solo el listado de ADM1; los ADM2 se piden por shard. */
export interface ArchivoPaisParticionado extends CabeceraArchivo {
  readonly particionado: true;
  readonly adm1: readonly Adm1Publico[];
}

export type ArchivoPais = ArchivoPaisCompleto | ArchivoPaisParticionado;

/** Shard de un ADM1 de un país particionado. */
export interface ArchivoShardAdm1 extends CabeceraArchivo {
  readonly adm1: string;
  readonly filas: readonly FilaGeo[];
}

/** Entrada por país en el manifiesto. `sha256`/`bytes` permiten verificar integridad y presupuesto. */
export interface EntradaPaisManifiesto {
  readonly pais: string;
  readonly particionado: boolean;
  readonly bytes: number;
  readonly sha256: string;
  readonly totalAdm1: number;
  readonly totalAdm2: number;
  /** Licencia y atribución de la fuente de este país (obligatorias: GeoNames es CC BY 4.0, DANE es dato abierto). */
  readonly fuente: string;
  readonly licencia: string;
  readonly atribucion: string;
}

export interface ManifiestoGeo {
  readonly formato: typeof FORMATO_GEO;
  /** Identificador de los DATOS publicados; va en la URL (`?v=`) para poder cachear "para siempre". */
  readonly version: string;
  readonly generadoEn: string | null;
  readonly paises: readonly EntradaPaisManifiesto[];
}

/** Insumo del constructor: una unidad vigente de la BD (`validoHasta` nulo ya filtrado por quien llama). */
export interface UnidadParaPublicar {
  readonly paisIso2: string;
  /** Ruta jerárquica ("CO/05/05001"); ver `core/geo/ruta.ts`. */
  readonly ruta: string;
  readonly nombre: string;
}

export interface FuentePais {
  readonly fuente: string;
  readonly licencia: string;
  readonly atribucion: string;
}
