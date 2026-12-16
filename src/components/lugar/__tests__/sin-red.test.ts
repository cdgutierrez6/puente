import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

/**
 * Invariante de privacidad: el selector y su prefill no hablan con ningún servicio externo.
 * La ÚNICA petición de red de esta carpeta está en `useGeoPais.ts` y va a /api/geo del mismo origen
 * (la lista de lugares; no lleva coordenadas). Todo lo demás —filtro, teclado, prefill, componentes—
 * no puede usar la red. (La prueba en navegador real la cubre el E2E de la persona afectada, T3.8.)
 */
const DIR = join(__dirname, "..");
const fuentes = readdirSync(DIR).filter((f) => /\.tsx?$/.test(f));
const sinComentarios = (archivo: string) =>
  readFileSync(join(DIR, archivo), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const RED = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\//;

describe("src/components/lugar: sin red externa", () => {
  it("hay fuentes que revisar", () => expect(fuentes.length).toBeGreaterThan(5));

  for (const archivo of fuentes.filter((f) => f !== "useGeoPais.ts")) {
    it(`${archivo}: sin fetch/XHR/beacon/WebSocket/URLs absolutas`, () => {
      expect(sinComentarios(archivo)).not.toMatch(RED);
    });
  }

  it("useGeoPais.ts: solo fetch de mano a URLs que construye datos.ts (relativas), sin URLs absolutas", () => {
    const codigo = sinComentarios("useGeoPais.ts");
    expect(codigo).not.toMatch(/XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:\/\//);
    const llamadas = codigo.match(/\bfetch\s*\(([^)]*)\)/g) ?? [];
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0]).toMatch(/fetch\(url,/); // la URL llega ya construida desde datos.ts
    expect(codigo).toMatch(/urlArchivoPais|urlShardAdm1/);
  });

  it("el prefill no recibe ni envía coordenadas a nadie: solo calcula", () => {
    const codigo = sinComentarios("prefill.ts");
    expect(codigo).not.toMatch(/\bimport\b[^;]*(fetch|axios|http)/i);
    expect(codigo).not.toMatch(/navigator\./);
  });
});
