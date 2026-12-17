import { gzipSync } from "node:zlib";
import { UMBRAL_SHARD_N2 } from "./fuentes";
import type { FilaSelect, Tamano, TamanoNivel2 } from "./tipos";

/**
 * Mide el tamaño REAL del JSON que se serviría (no una estimación): se serializa la forma
 * compacta [[id, nombre], ...] y se comprime con gzip nivel 9. Brotli lo haría más chico aún,
 * así que gzip es un techo conservador para lo que verá el usuario.
 */
export function medirJson(filas: readonly FilaSelect[]): Tamano {
  const json = JSON.stringify(filas);
  return {
    crudoBytes: Buffer.byteLength(json, "utf8"),
    gzipBytes: gzipSync(json, { level: 9 }).length,
  };
}

/**
 * Tamaño del nivel 2 de un país. Si supera UMBRAL_SHARD_N2 filas se mide como un archivo por
 * ADM1 (`grupos` = filas agrupadas por su ADM1); si no, como un solo archivo.
 * Devuelve el total (suma de archivos) y el mayor shard, que es lo que más pesa en una carga.
 */
export function medirNivel2(grupos: ReadonlyMap<string, readonly FilaSelect[]>): TamanoNivel2 {
  const todas = [...grupos.values()].flat();
  if (todas.length <= UMBRAL_SHARD_N2) {
    const unico = medirJson(todas);
    return { ...unico, estrategia: "un-archivo", archivos: 1, mayorShard: unico };
  }
  let crudoBytes = 0;
  let gzipBytes = 0;
  let mayor: Tamano = { crudoBytes: 0, gzipBytes: 0 };
  for (const filas of grupos.values()) {
    const t = medirJson(filas);
    crudoBytes += t.crudoBytes;
    gzipBytes += t.gzipBytes;
    if (t.crudoBytes > mayor.crudoBytes) mayor = t;
  }
  return { crudoBytes, gzipBytes, estrategia: "shard-por-adm1", archivos: grupos.size, mayorShard: mayor };
}
