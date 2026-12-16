import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

/**
 * Invariante de privacidad: las coordenadas nunca salen de este módulo hacia la red.
 * Si alguien necesita enviar algo, lo hace fuera de src/lib/geoloc, con el dato ya confirmado.
 * (El test de red real en navegador lo cubre el E2E de T5.5.)
 */
const DIR = join(__dirname, "..");
const fuentes = readdirSync(DIR).filter((f) => /\.tsx?$/.test(f));

describe("src/lib/geoloc no usa la red", () => {
  it("hay fuentes que revisar", () => expect(fuentes.length).toBeGreaterThan(0));
  for (const archivo of fuentes) {
    it(`${archivo}: sin fetch/XHR/beacon/WebSocket/URLs externas`, () => {
      // Se quitan comentarios para que la documentación pueda nombrar estas APIs.
      const codigo = readFileSync(join(DIR, archivo), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      expect(codigo).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\//);
    });
  }
});
