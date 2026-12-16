/**
 * Tarjeta mínima de la persona atrapada (D-13-3, aprobada por Cristian). T10.9.
 *
 * Una sola fuente de verdad: la tarjeta NO tiene textos propios. Son los 5 consejos
 * `publicada_provisional` de `consejos/CO/atrapado.ts`, en `textoCorto`. La pantalla `/sos/atrapado`
 * y la imagen de "Prepara tu teléfono" (T10.13) deben salir de aquí, nunca de un texto aparte.
 *
 * Las líneas llegan por `resolverConsejos` (la puerta que exige estado, fuente y lista negra). Esta
 * función solo las ordena y recorta a 5: si algo no pasó la puerta, la tarjeta sale con menos líneas.
 */
import type { ConsejoMostrable } from "../guias/resolver";
import { AVISO_PROVISIONAL_SIN_FIRMA } from "../guias/tipos";
import { IDS_TARJETA_MINIMA } from "../guias/consejos/CO/atrapado";

export const MAX_LINEAS_TARJETA = 5;
export const MAX_PALABRAS_POR_LINEA = 12;

/** Rótulo obligatorio de la tarjeta: es el mismo aviso que el resolver adjunta a lo provisional. */
export const ROTULO_TARJETA = AVISO_PROVISIONAL_SIN_FIRMA;

/**
 * Encabezado: el número local va PRIMERO (invariante del juez). `{NUMERO_EMERGENCIA}` lo resuelve el
 * registro de números según el país; aquí nunca se escribe una cifra.
 */
export const ENCABEZADO_TARJETA = "Si hay riesgo para tu vida, llama al {NUMERO_EMERGENCIA}.";

/** Pie: sin promesas y sin patrocinio. "asegurar" y no "garantizar" para pasar la lista negra. */
export const PIE_TARJETA =
  "Puente no es el servicio de emergencias y no puede asegurar que alguien llegue. Un teléfono no reemplaza el silbato ni los golpes.";

export const cuentaPalabras = (linea: string) => linea.trim().split(/\s+/).filter(Boolean).length;

/** Líneas de la tarjeta, en orden, a partir de lo que el resolver dejó mostrar (`textoCorto`, o `texto`). */
export function lineasDeTarjeta(mostrables: readonly ConsejoMostrable[]): string[] {
  return IDS_TARJETA_MINIMA.map((id) => mostrables.find((m) => m.id === id))
    .filter((m): m is ConsejoMostrable => m !== undefined)
    .map((m) => m.textoCorto ?? m.texto)
    .slice(0, MAX_LINEAS_TARJETA);
}
