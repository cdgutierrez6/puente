// Utilidades de lectura del repositorio para los tests de invariantes (solo lectura, sin red).
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/** Raíz del proyecto (este archivo vive en src/test/invariantes). */
export const RAIZ = join(__dirname, "..", "..", "..");

/** Carpetas que nunca son código fuente del proyecto: dependencias, builds, cobertura y VCS. */
const IGNORADAS = new Set(["node_modules", ".next", "coverage", ".git", "playwright-report", "test-results"]);

export const aRutaRelativa = (ruta: string): string => relative(RAIZ, ruta).replaceAll("\\", "/");

/** Lista recursivamente los archivos bajo `dir` (ruta absoluta) que cumplan `filtro`. */
export function listarArchivos(dir: string, filtro: (ruta: string) => boolean = () => true): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((nombre) => {
    if (IGNORADAS.has(nombre)) return [];
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return listarArchivos(ruta, filtro);
    return filtro(ruta) ? [ruta] : [];
  });
}

export const leer = (ruta: string): string => readFileSync(ruta, "utf8");
