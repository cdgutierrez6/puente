import { readFile } from "node:fs/promises";
import path from "node:path";
import { ARCHIVO_MANIFIESTO } from "./rutas";
import type { ManifiestoGeo } from "./formato";

/**
 * Lee los JSON estáticos de `public/geo/`. Solo lectura; el disco se inyecta para poder probar sin él.
 * Un archivo ausente es `null` (el dato no está publicado); uno ilegible o corrupto LANZA, porque
 * es una falla nuestra y no debe confundirse con "no hay datos".
 */
export type LeerArchivo = (rutaRelativa: string) => Promise<string | null>;

const DIRECTORIO_GEO = path.join(process.cwd(), "public", "geo");

export const leerDeDisco: LeerArchivo = async (rutaRelativa) => {
  const destino = path.join(DIRECTORIO_GEO, rutaRelativa);
  // Cinturón: las rutas ya salen de segmentos validados, pero aquí se comprueba que no se escape.
  if (!destino.startsWith(DIRECTORIO_GEO + path.sep)) throw new Error("Ruta geo fuera del directorio público");
  try {
    return await readFile(destino, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw err;
  }
};

export async function leerManifiesto(leer: LeerArchivo = leerDeDisco): Promise<ManifiestoGeo | null> {
  const texto = await leer(ARCHIVO_MANIFIESTO);
  return texto === null ? null : (JSON.parse(texto) as ManifiestoGeo);
}
