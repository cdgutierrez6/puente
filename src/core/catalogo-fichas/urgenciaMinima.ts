import { NIVELES_URGENCIA, type FlagsVulnerabilidad, type NivelUrgencia } from "../domain/enums";
import type { ResultadoTriage } from "../triage/contract";
import { FICHAS } from "./fichas";
import type { CodigoFicha } from "./tipos";

/**
 * Urgencia mínima por ficha (opción A de 12b §9.2).
 *
 * Problema: las fichas con padre OTROS (salir, niño solo, movilidad...) heredarían el peso 10 de
 * `PESO_CATEGORIA[OTROS]` y quedarían detrás de "necesito higiene" (60). Solución sin tocar el
 * enum ni `prioridad.ts`: al armar el caso, la urgencia NUNCA baja del mínimo de su ficha.
 *
 * La tabla no se repite aquí: se lee de `fichas.ts` (una sola fuente de verdad por dato).
 *
 * Solo sube, nunca baja (la urgencia marca el piso, igual que en `calcularNivel`). Por eso NO se
 * implementa la nota "URGENTE si ATR_AISLADO" de 12b: bajar un caso de atrapado de CRITICO_VIDA a
 * URGENTE es justo el error que más cuesta. Queda como decisión pendiente para quien coordina.
 */

/** Urgencia mínima de una ficha, o `null` si no fuerza ninguna (BUSCO_PERSONA no crea Caso). */
export function urgenciaMinimaDeFicha(codigo: CodigoFicha): NivelUrgencia | null {
  const ficha = FICHAS[codigo];
  return ficha.creaCaso ? ficha.urgenciaMinima : null;
}

/** La más grave de dos urgencias (`NIVELES_URGENCIA` va de más a menos grave). */
export function urgenciaMasGrave(a: NivelUrgencia, b: NivelUrgencia): NivelUrgencia {
  return NIVELES_URGENCIA.indexOf(a) <= NIVELES_URGENCIA.indexOf(b) ? a : b;
}

/** La urgencia resultante: la calculada o el mayor mínimo de las fichas elegidas, la que sea más grave. */
export function aplicarUrgenciaMinima(urgencia: NivelUrgencia, fichas: readonly CodigoFicha[]): NivelUrgencia {
  return fichas.reduce<NivelUrgencia>((actual, codigo) => {
    const minimo = urgenciaMinimaDeFicha(codigo);
    return minimo === null ? actual : urgenciaMasGrave(actual, minimo);
  }, urgencia);
}

/** Banderas de vulnerabilidad que encienden las fichas elegidas (se suman a las que ya había). */
export function banderasDeFichas(base: FlagsVulnerabilidad, fichas: readonly CodigoFicha[]): FlagsVulnerabilidad {
  const resultado: FlagsVulnerabilidad = { ...base };
  for (const codigo of fichas) {
    for (const bandera of FICHAS[codigo].activaBanderas) resultado[bandera] = true;
  }
  return resultado;
}

/**
 * Aplica las fichas a un resultado de triaje: sube la urgencia al piso y suma banderas. Devuelve
 * una copia; no toca el original. Puro: el mismo triaje y las mismas fichas dan siempre lo mismo.
 */
export function aplicarFichasAlTriaje(resultado: ResultadoTriage, fichas: readonly CodigoFicha[]): ResultadoTriage {
  return {
    ...resultado,
    urgencia: aplicarUrgenciaMinima(resultado.urgencia, fichas),
    flags: banderasDeFichas(resultado.flags, fichas),
  };
}
