import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Invariante (T3.3): la lectura geográfica NO hace peticiones externas. La geocodificación externa
 * está prohibida para coordenadas de SOS; si alguien la cuela aquí, esta prueba rompe el build.
 */
function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) return n === "__tests__" ? [] : fuentes(p);
    return /\.tsx?$/.test(n) ? [p] : [];
  });
}

describe("lectura geográfica sin red", () => {
  const raices = [path.join(process.cwd(), "src/core/geo/lectura"), path.join(process.cwd(), "src/app/api/geo")];
  const archivos = raices.flatMap(fuentes);

  it("encuentra archivos que revisar", () => expect(archivos.length).toBeGreaterThan(5));

  it.each(archivos.map((a) => [path.relative(process.cwd(), a), a]))("%s no usa fetch/XHR ni URLs absolutas", (_n, ruta) => {
    const codigo = readFileSync(ruta, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(codigo).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|axios|nominatim|geocod/i);
    expect(codigo).not.toMatch(/https?:\/\//);
  });
});
