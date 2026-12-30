import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { esBaseLocal } from "../lib/config.mjs";
import { validarCapitulo } from "../lib/capitulo.mjs";
import { dividirEnBloques } from "../lib/subtitulos.mjs";
import { textoDescripcion } from "../lib/descripcion.mjs";
import { renderDiapositiva } from "../lib/diapositivas.mjs";
import { ROTULO_IMAGEN_IA } from "../lib/config.mjs";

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

  it("escena.base y aviso: solo instancias locales, y la franja no puede callar la voz sintética", () => {
    const c = { id: "z", titulo: "Z", escenas: [{ tipo: "movil", ruta: "/", narracion: "x" }] };
    expect(() => validarCapitulo({ ...c, escenas: [{ ...c.escenas[0], base: "http://localhost:3922" }] })).not.toThrow();
    expect(() => validarCapitulo({ ...c, escenas: [{ ...c.escenas[0], base: "https://puente-ayuda.vercel.app" }] })).toThrow(/base/);
    expect(() => validarCapitulo({ ...c, aviso: "SIMULACRO" })).toThrow(/Voz sintética/);
  });

  it("toda foto de diapositiva sale rotulada como hecha con IA y no acepta rutas fuera de public/portada", () => {
    const d = { titulo: "T", imagen: "vecinos-800.webp" };
    expect(renderDiapositiva(d)).toContain(ROTULO_IMAGEN_IA);
    expect(renderDiapositiva({ titulo: "T" })).not.toContain(ROTULO_IMAGEN_IA);
    const c = { id: "z", titulo: "Z", escenas: [{ tipo: "diapositiva", narracion: "x", diapositiva: { titulo: "T", imagen: "../x.webp" } }] };
    expect(() => validarCapitulo(c)).toThrow(/imagen/);
  });

  it("c6 es un simulacro: se dice en la voz, en la franja y en el título, y cierra diciendo que no hay rescatistas", () => {
    const { c } = cargados.find(({ f }) => f === "c6-historia.mjs");
    expect(c.aviso).toContain("SIMULACRO");
    expect(c.escenas[0].narracion).toMatch(/simulacro/i);
    expect(c.escenas.map((e) => e.narracion).join(" ")).toMatch(/no hay rescatistas reales/i);
  });

  it.each(["c7-avance.mjs", "c8a-explicativo-pedir-ayuda.mjs", "c8b-explicativo-celular-y-panel.mjs"])("%s: no rebaja el proyecto ni oculta que aún no atiende emergencias", (archivo) => {
    const { c } = cargados.find(({ f }) => f === archivo);
    const dicho = c.escenas.map((e) => [e.narracion, e.titulo, JSON.stringify(e.diapositiva ?? {})].join(" ")).join(" ");
    expect(`${c.titulo} ${c.aviso} ${dicho}`).not.toMatch(/\bdemo\b|demostraci/i);
    expect(dicho).toMatch(/no atiende emergencias reales/i);
    expect(dicho).toMatch(/no hay rescatistas conectados ni alianzas/i);
  });

  it.each(["c7-avance.mjs", "c8a-explicativo-pedir-ayuda.mjs", "c8b-explicativo-celular-y-panel.mjs"])("%s: graba la app tal cual (con el simulacro) y rotula lo no desplegado", (archivo) => {
    const { c, fuente } = cargados.find(({ f }) => f === archivo);
    expect(fuente).not.toMatch(/SinFranjaDeEjercicio|esSimulacro/);
    expect(c.escenas.some((e) => /^Por publicar/.test(e.titulo ?? ""))).toBe(true);
  });

  it("lo que un capítulo oculta con css/scripts está DECLARADO en `oculta`, y el que no oculta no afirma nada", () => {
    for (const { c, fuente } of cargados) {
      const tapa = /\b(css|scriptInicial|initScript)\s*:/.test(fuente) || /addStyleTag/.test(fuente);
      if (tapa && !c.soloPrueba) expect(c.oculta?.length ?? 0, `${c.id} tapa algo pero no lo declara`).toBeGreaterThan(0);
      if (!c.oculta?.length) expect(textoDescripcion(c.titulo, c.oculta, c.aviso), c.id).not.toContain("se ocultaron");
    }
  });

  it("todo capítulo que escribe o inicia sesión declara una base local (producción es de solo lectura)", () => {
    for (const { c, fuente } of cargados) {
      if (/escribirLento|entrarComoCoordinador/.test(fuente)) expect(esBaseLocal(c.base ?? ""), `${c.id} escribe/entra sin base local`).toBe(true);
    }
  });
});
