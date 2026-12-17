// Lectura de los `import` de un archivo, compartida por los tests de arquitectura (solo lectura).

/** Cubre `from "x"`, `import "x"`, `import("x")`, `require("x")` y `export … from "x"`, también multilínea. */
const ESPECIFICADOR = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"']+)["']/g;

/** Quita comentarios para no contar imports citados en la documentación de un archivo. */
export const sinComentarios = (fuente: string): string => fuente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

/** Todos los especificadores importados por `fuente` (con repetidos), sin contar los de comentarios. */
export const especificadoresDeImport = (fuente: string): string[] => [...sinComentarios(fuente).matchAll(ESPECIFICADOR)].map((m) => m[1]);
