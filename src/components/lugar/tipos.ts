/**
 * Tipos del selector de lugar (T3.4). Sin dependencias de React ni de red: los comparten la
 * lógica pura (filtro, teclado, prefill) y los componentes.
 */

/** Un lugar elegible (departamento, municipio, país…). El código se interpreta dentro de su lista. */
export interface OpcionLugar {
  readonly codigo: string;
  readonly nombre: string;
  /** Texto secundario opcional (p. ej. el departamento de un municipio). Se muestra y también se busca. */
  readonly detalle?: string;
  /**
   * Centro aproximado, solo para sugerir el lugar por cercanía (prefill LOCAL). La lectura geográfica
   * pública (T3.3) hoy NO trae centroides: sin esto el prefill simplemente no sugiere nada.
   */
  readonly centro?: { readonly lat: number; readonly lng: number };
}

/**
 * Lo que la persona dejó elegido. "No encuentro mi lugar" es un resultado de primera clase y no un
 * error: quien no encuentra su lugar debe poder seguir sin escribir nada (la referencia es opcional).
 */
export type LugarElegido =
  | { readonly tipo: "opcion"; readonly codigo: string; readonly nombre: string }
  | { readonly tipo: "no-encuentro"; readonly referencia: string };

/**
 * Valor de la fila "No encuentro mi lugar". Lleva ":" porque un código de lugar nunca lo tiene
 * (los códigos son dígitos o letras: ver `esAdm1Valido`), así que no puede chocar con uno real.
 */
export const VALOR_NO_ENCUENTRO = "::no-encuentro";
