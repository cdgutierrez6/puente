import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Invariantes de ESTRUCTURA del mapa que un revisor humano olvidaría. Se prueban leyendo el
 * código fuente porque no hay jsdom en el proyecto; el comportamiento real lo cubre Playwright (track C).
 */
const DIR = join(process.cwd(), "src/components/mapa");
const PAGINA = join(process.cwd(), "src/app/(public)/mapa/page.tsx");
const codigo = (f: string) => readFileSync(f, "utf8");
const fuentes = readdirSync(DIR).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ f, src: codigo(join(DIR, f)) }));

describe("estructura del mapa público", () => {
  it("ningún archivo usa h-screen/min-h-screen (la barra del navegador móvil cortaría el mapa)", () => {
    for (const { f, src } of [...fuentes, { f: "page.tsx", src: codigo(PAGINA) }]) {
      expect(src, f).not.toMatch(/\b(min-)?h-screen\b/);
    }
  });

  it("MapLibre solo se importa en MapaZonas y MapaPublico lo carga con next/dynamic ssr:false", () => {
    const conMaplibre = fuentes.filter(({ src }) => /from "maplibre-gl"/.test(src)).map(({ f }) => f);
    expect(conMaplibre).toEqual(["MapaZonas.tsx"]);
    const publico = fuentes.find(({ f }) => f === "MapaPublico.tsx")!.src;
    expect(publico).toMatch(/dynamic\(\(\) => import\("\.\/MapaZonas"\)/);
    expect(publico).toContain("ssr: false");
  });

  it("no hay catch vacío: el error de carga nunca se traga", () => {
    for (const { f, src } of fuentes) expect(src, f).not.toMatch(/catch\s*(\([^)]*\))?\s*\{\s*(\/\*[^*]*\*\/)?\s*\}/);
  });

  it("el popup no construye HTML en cadena (sin setHTML/innerHTML)", () => {
    for (const { f, src } of fuentes) expect(src, f).not.toMatch(/setHTML|innerHTML/);
  });

  it("la página no fija ningún origen de tiles fuera de la constante por defecto", () => {
    const origenes = [...codigo(PAGINA).matchAll(/https:\/\/[^/"'\s]+/g)].map((m) => m[0]);
    expect(new Set(origenes)).toEqual(new Set(["https://tile.openstreetmap.org"]));
  });

  it("MapaZonas fija la URL del worker de MapLibre (Turbopack rompe la que calcula solo)", () => {
    const mapa = fuentes.find(({ f }) => f === "MapaZonas.tsx")!.src;
    expect(mapa).toMatch(/setWorkerUrl\(new URL\([^)]*maplibre-gl-worker\.mjs[^)]*import\.meta\.url\)/);
  });

  it("la página y su esqueleto usan <main> con w-full (en un flex-col sin él el contenido ensancha la página)", () => {
    for (const archivo of [PAGINA, PAGINA.replace("page.tsx", "loading.tsx")]) {
      expect(codigo(archivo), archivo).toMatch(/<main (?:id="contenido" )?className="[^"]*\bw-full\b/);
    }
  });
});
