/**
 * Estado del recorrido guiado que sobrevive a una navegación: el paso actual va en el hash de la
 * URL (`/demo#paso-3`, enlazable y estático) y se copia a sessionStorage para que otras páginas
 * ofrezcan "Volver al recorrido". Funciones puras: lo único frágil (parsear el hash) se prueba.
 */

export const CLAVE_PASO_RECORRIDO = "puente.recorrido.paso";
export const RUTA_RECORRIDO = "/demo";

/** Hash de un paso, numerado desde 1 como lo ve la persona. */
export function hashDePaso(numero: number): string {
  return `#paso-${numero}`;
}

export function enlaceDePaso(numero: number): string {
  return `${RUTA_RECORRIDO}${hashDePaso(numero)}`;
}

/**
 * Convierte "#paso-3" (o "3") en el índice base 0 del paso, o null si no es un paso válido de un
 * recorrido de `total` pasos. Estricto a propósito: un hash ajeno (#estado-del-piloto, #x) no
 * debe mover el recorrido.
 */
export function indiceDePaso(valor: string | null | undefined, total: number): number | null {
  if (!valor) return null;
  const m = /^(?:#paso-)?(\d{1,2})$/.exec(valor.trim());
  if (!m) return null;
  const numero = Number(m[1]);
  return numero >= 1 && numero <= total ? numero - 1 : null;
}
