import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { esBaseLocal } from "../lib/config.mjs";
import { validarCapitulo } from "../lib/capitulo.mjs";
import { dividirEnBloques } from "../lib/subtitulos.mjs";
import { textoDescripcion } from "../lib/descripcion.mjs";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "../capitulos");
const archivos = readdirSync(DIR).filter((f) => f.endsWith(".mjs") && !f.startsWith("_"));
// import.meta.glob (y no import() dinámico): la ruta del repo tiene espacios y Vite no resuelve esa URL.
const modulos = import.meta.glob("../capitulos/*.mjs", { eager: true });
const cargados = archivos.map((f) => ({ f, c: modulos[`../capitulos/${f}`].default, fuente: readFileSync(join(DIR, f), "utf8") }));

describe("capítulos: contrato y coherencia", () => {
  it("hay capítulos que revisar", () => {
    expect(cargados.length).toBeGreaterThanOrEqual(7);
  });

  it("los ids son únicos y coinciden con el nombre del archivo", () => {
    const ids = cargados.map(({ c }) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { f, c } of cargados) expect(f, c.id).toBe(`${c.id}.mjs`);
  });

  it.each(cargados.map(({ f, c, fuente }) => [f, c, fuente]))("%s: pasa validarCapitulo y sus subtítulos caben en pantalla", (_f, c) => {
    expect(() => validarCapitulo(c)).not.toThrow();
    for (const e of c.escenas) {
      expect(e.narracion.trim().length).toBeGreaterThan(0);
      expect(() => dividirEnBloques(e.subtitulo ?? e.narracion), e.narracion.slice(0, 40)).not.toThrow();
    }
  });

  it("zoom: válido solo en escritorio y dentro de rango", () => {
    const base = { id: "z", titulo: "Z", escenas: [{ tipo: "escritorio", ruta: "/", narracion: "x", zoom: 1.2 }] };
    expect(() => validarCapitulo(base)).not.toThrow();
    expect(() => validarCapitulo({ ...base, escenas: [{ ...base.escenas[0], zoom: 3 }] })).toThrow(/zoom/);
    expect(() => validarCapitulo({ ...base, escenas: [{ ...base.escenas[0], tipo: "movil" }] })).toThrow(/zoom/);
  });

  it("lo que un capítulo oculta con css/scripts está DECLARADO en `oculta`, y el que no oculta no afirma nada", () => {
    for (const { c, fuente } of cargados) {
      const tapa = /\b(css|scriptInicial|initScript)\s*:/.test(fuente) || /addStyleTag/.test(fuente);
      if (tapa && !c.soloPrueba) expect(c.oculta?.length ?? 0, `${c.id} tapa algo pero no lo declara`).toBeGreaterThan(0);
      if (!c.oculta?.length) expect(textoDescripcion(c.titulo, c.oculta), c.id).not.toContain("se ocultaron");
    }
  });

  it("todo capítulo que escribe o inicia sesión declara una base local (producción es de solo lectura)", () => {
    for (const { c, fuente } of cargados) {
      if (/escribirLento|entrarComoCoordinador/.test(fuente)) expect(esBaseLocal(c.base ?? ""), `${c.id} escribe/entra sin base local`).toBe(true);
    }
  });
});
