import type { IdFuente } from "./fuentes";

/** Fila de countryInfo.txt que nos interesa. */
export interface PaisGeonames {
  readonly iso2: string;
  readonly nombre: string;
  readonly geonameId: string;
}

/** Fila de admin1CodesASCII.txt o admin2Codes.txt. `codigo` es "CO.34" (ADM1) o "CO.34.001" (ADM2). */
export interface UnidadAdminGeonames {
  readonly codigo: string;
  readonly nombre: string;
  readonly geonameId: string;
}

export interface ResultadoParseo<T> {
  readonly filas: readonly T[];
  /** Líneas con formato inesperado: se cuentan, no se ocultan (dimensión "completitud"). */
  readonly descartadas: number;
}

/** Municipio de DIVIPOLA ya normalizado (coordenadas con punto decimal, o null). */
export interface MunicipioDane {
  readonly codDepto: string;
  readonly departamento: string;
  readonly codMpio: string;
  readonly nombre: string;
  readonly lat: number | null;
  readonly lng: number | null;
}

/** Par [id, nombre]: forma compacta del JSON que se serviría al cliente (informe 03, sección 2). */
export type FilaSelect = readonly [id: string, nombre: string];

export interface Tamano {
  readonly crudoBytes: number;
  readonly gzipBytes: number;
}

export interface TamanoNivel2 extends Tamano {
  readonly estrategia: "un-archivo" | "shard-por-adm1";
  readonly archivos: number;
  readonly mayorShard: Tamano;
}

export type NivelSugerido = "solo-pais" | "pais-region" | "pais-region-municipio";

export interface FilaCobertura {
  readonly iso2: string;
  readonly pais: string;
  readonly fuente: IdFuente;
  readonly licencia: string;
  readonly atribucion: string;
  readonly n1: number;
  readonly n2: number;
  /** Unidades nivel-2 cuyo código de ADM1 no existe en la tabla de ADM1. */
  readonly n2SinPadre: number;
  readonly nivelSugerido: NivelSugerido;
  /** null cuando el nivel no existe para el país: no se inventa un tamaño. */
  readonly tamanoN1: Tamano | null;
  readonly tamanoN2: TamanoNivel2 | null;
  /** Conteo de GeoNames para el mismo país, solo como contraste cuando manda una fuente oficial. */
  readonly contrasteGeonames?: { readonly n1: number; readonly n2: number };
}

export type EstadoGate = "ok" | "alerta" | "falla" | "no_medido";

export interface VerificacionGate {
  readonly dimension:
    | "completitud"
    | "unicidad"
    | "rango"
    | "referencial"
    | "volumen"
    | "freshness"
    | "lineage";
  readonly estado: EstadoGate;
  readonly detalle: string;
}

export interface ResultadoGate {
  /** "falla" si alguna dimensión falla; "alerta" si alguna alerta; "ok" en otro caso. */
  readonly estado: "ok" | "alerta" | "falla";
  readonly verificaciones: readonly VerificacionGate[];
}

/** Rastro de un archivo bajado: sin esto el snapshot no es reproducible (dimensión "lineage"). */
export interface ArchivoSnapshot {
  readonly fuente: IdFuente;
  readonly archivo: string;
  readonly url: string;
  readonly sha256: string;
  readonly bytes: number;
  /** Cabecera Last-Modified del servidor (ISO) o null si no la envió. */
  readonly modificadoEn: string | null;
  readonly descargadoEn: string;
}
