import { lineaDeEstado, type EntradaLineaEstado } from "../seguimiento/linea-estado";

/**
 * Frase de "dónde va tu caso": la descripción del último paso ALCANZADO de la línea de estado.
 * Sale solo de datos que el servidor ya tiene (misma fuente que la línea), así que no puede
 * decir nada que la línea no diga: ni progreso inventado ni "ayuda en camino".
 */
export function resumenEstado(e: EntradaLineaEstado): string {
  const alcanzados = lineaDeEstado(e).filter((p) => p.alcanzado);
  return alcanzados[alcanzados.length - 1].descripcion; // RECIBIDO siempre está alcanzado
}
