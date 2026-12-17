import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsearLibro, type Movimiento } from "@/content/apoyo";

/**
 * Lee data/fondos.csv, el libro de fondos versionado en git (así cada cambio queda en el
 * historial y se puede auditar). Solo corre en el servidor.
 *
 * Si el archivo falla, la página NO inventa un libro vacío (parecería "sin movimientos" cuando
 * en realidad no se pudo leer): deja que el error se vea. La prueba de coherencia lo atrapa en CI.
 */
export function leerLibroDeFondos(): Movimiento[] {
  return parsearLibro(readFileSync(join(process.cwd(), "data", "fondos.csv"), "utf8"));
}
