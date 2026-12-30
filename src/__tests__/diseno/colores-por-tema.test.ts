import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  COLORES_LITERALES,
  RAIZ,
  archivosFuente,
  contraste,
  cuerpoDeBloque,
  leer,
  relativa,
  sinComentarios,
} from "./utiles";

/**
 * INVARIANTE: ningún color de la interfaz se queda igual "por olvido" al cambiar de tema. Cada
 * utilidad de color usada en src o bien tiene valor en el tema oscuro (globals.css) o bien está
 * declarada aquí como superficie de color propio. Un FONDO solo cuenta como cubierto si tiene su
 * `--background-color-*` oscuro Y el puente en `@theme` (sin puente, Tailwind no lee la variable). Así un `bg-white` nuevo, o un `text-gray-800`,
 * no vuelve a dejar texto claro sobre fondo blanco (auditoría de la ronda 6).
 */

const css = leer(join(RAIZ, "src/app/globals.css"));
const oscuro = cuerpoDeBloque(css, 'html[data-ui="v2"][data-tema="oscuro"]');
const automatico = cuerpoDeBloque(
  cuerpoDeBloque(css, "@media (prefers-color-scheme: dark)"),
  'html[data-ui="v2"][data-apariencia="auto"]:not([data-contraste])',
);

const declaraciones = (bloque: string): Record<string, string> =>
  Object.fromEntries(
    [...bloque.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
const OSCURO = declaraciones(oscuro);

/** Todo lo declarado en los bloques `@theme`: solo eso genera utilidades que leen la variable. */
const TEMA_BASE = Object.assign(
  {},
  ...[...css.matchAll(/^@theme[^{\n]*\{/gm)].map((m) => declaraciones(cuerpoDeBloque(css.slice(m.index), "@theme"))),
) as Record<string, string>;

/** Prefijos que pintan SUPERFICIE: el `--color-*` oscuro es para texto y no los cubre. */
const DE_FONDO = new Set(["bg", "from", "via", "to"]);
/** Grises que el tema oscuro redefine para texto heredado (ver globals.css). */
const GRIS_DE_TEXTO = /^--color-gray-[4-7]00$/;

const ESPACIO: Record<string, string> = { bg: "--background-color", text: "--text-color", border: "--border-color", accent: "--accent-color" };

/** Superficies que se ven IGUAL en todos los temas a propósito (fondo sólido con su propio texto). */
const FIJOS = new Set([
  "bg-black", // velo de diálogo y hover de botón oscuro
  "bg-red-500", "bg-red-600", "bg-red-700", "bg-red-800", "bg-red-900", "bg-orange-700",
  "bg-blue-600", "bg-emerald-800", "bg-emerald-900", "bg-amber-400", "bg-yellow-300",
  "text-white", "text-black", "text-red-50", // solo sobre los fondos sólidos de arriba
  "text-gray-200", "text-gray-300", // solo sobre bg-gray-900
  "border-amber-500", "ring-red-700",
]);

const UTILIDAD =
  /(?<![\w-])(bg|text|border|ring|divide|outline|decoration|placeholder|fill|stroke|accent|from|via|to)(?:-[trblxyse])?-(white|black|marca|marca-oscuro|tinta|tinta-suave|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})(?![\w-])/g;

/** Texto de marca y fondo de marca: el rojo sólido no cambia, el rojo COMO TEXTO sí. */
const SOLIDOS_DE_MARCA = new Set(["bg-marca", "border-marca", "bg-marca-oscuro"]);

function sinTema(codigo: string): string[] {
  return [...sinComentarios(codigo).matchAll(UTILIDAD)].flatMap(([, prefijo, color]) => {
    const utilidad = `${prefijo}-${color}`;
    if (FIJOS.has(utilidad) || SOLIDOS_DE_MARCA.has(utilidad)) return [];
    const espacio = ESPACIO[prefijo];
    const puente = `${espacio}-${color}`;
    const porPuente = puente in OSCURO && puente in TEMA_BASE;
    const porColor = !DE_FONDO.has(prefijo) && `--color-${color}` in OSCURO;
    return porPuente || porColor ? [] : [utilidad];
  });
}

/**
 * Archivos que pintan con colores literales porque no pueden (o no deben) seguir el tema: HTML sin
 * hoja de estilos, imagen generada, lienzo y marcadores del mapa (su fondo es siempre claro) y los
 * trazos de marca de la ilustración de la portada v1.
 */
const LITERALES_PERMITIDOS = new Set([
  "src/app/global-error.tsx",
  "src/app/opengraph-image.tsx",
  "src/app/manifest.ts",
  "src/app/(public)/page.tsx",
  "src/components/mapa/MapaZonas.tsx",
  "src/components/mapa/marcador.ts",
  "src/components/mapa/zonas.ts", // niveles del mapa, sobre lienzo claro
  "src/components/prepara/tarjeta-svg.ts", // tarjeta que se descarga como imagen
  "src/components/demo/Grano.tsx",
  "src/lib/sitio.ts",
  "src/components/app-instalada/pantalla-sin-conexion.ts", // HTML autocontenido sin red; trae su propio tema oscuro
]);

/** Quita los fallbacks `var(--token,#hex)`: ahí manda el token, que sí cambia con el tema. */
const sinFallbacks = (codigo: string) => sinComentarios(codigo).replace(/var\(\s*--[\w-]+\s*,\s*#[0-9a-fA-F]{3,8}\s*\)/g, "");

const fuentes = archivosFuente("src").map((ruta) => ({ nombre: relativa(ruta), codigo: leer(ruta) }));

describe("colores que cambian con el tema", () => {
  it("toda utilidad de color usada en src tiene valor oscuro o es una superficie fija declarada", () => {
    const faltan = fuentes.flatMap((f) => sinTema(f.codigo).map((u) => `${f.nombre}: ${u}`));
    expect(faltan).toEqual([]);
  });

  it("no hay colores literales fuera de los archivos que no pueden usar tokens", () => {
    const sueltos = fuentes
      .filter((f) => !LITERALES_PERMITIDOS.has(f.nombre))
      .flatMap((f) => [...sinFallbacks(f.codigo).matchAll(COLORES_LITERALES)].map((m) => `${f.nombre}: ${m[0]}`));
    expect(sueltos).toEqual([]);
  });

  it("texto blanco sobre el color de acción está prohibido (en oscuro el acento es claro)", () => {
    const mal = fuentes.filter((f) => /bg-(?:accion|\[var\(--color-accion[^\]]*\])(?:\s+[\w:-]+)*\s+text-white(?![\w-])/.test(f.codigo));
    expect(mal.map((f) => f.nombre)).toEqual([]);
  });

  it("cada superficie oscura tiene su puente en @theme (sin él Tailwind no la lee)", () => {
    const porEspacio = Object.keys(OSCURO).filter((k) => /^--(background|text|border|accent)-color-/.test(k));
    expect(porEspacio.length).toBeGreaterThan(10);
    expect(porEspacio.filter((k) => !(k in TEMA_BASE))).toEqual([]);
  });

  it("el bloque oscuro y el automático declaran lo mismo, incluidas las superficies", () => {
    expect(declaraciones(automatico)).toEqual(OSCURO);
  });

  it("cada texto y fondo oscuro cumple 4,5:1 en las superficies donde puede caer", () => {
    const fondos = Object.entries(OSCURO).filter(([k]) => k.startsWith("--background-color-"));
    const solidos = /gray-(700|800|900)$/; // botones y burbujas: llevan texto blanco
    const superficies = [["--color-papel", OSCURO["--color-papel"]], ...fondos.filter(([k]) => !solidos.test(k))];
    const textos = Object.entries(OSCURO).filter(([k]) => k.startsWith("--text-color-") || GRIS_DE_TEXTO.test(k));
    expect(textos.filter(([k]) => GRIS_DE_TEXTO.test(k))).toHaveLength(4);
    const fallos = superficies.flatMap(([fondo, f]) =>
      textos.filter(([, t]) => contraste(t, f) < 4.5).map(([texto]) => `${texto} sobre ${fondo}`),
    );
    for (const [fondo, f] of fondos.filter(([k]) => solidos.test(k))) {
      if (contraste("#ffffff", f) < 4.5) fallos.push(`blanco sobre ${fondo}`);
    }
    expect(textos.length).toBeGreaterThan(10);
    expect(fallos).toEqual([]);
  });

  it("NEGATIVO: un fondo o un texto fijo nuevo se detecta", () => {
    expect(sinTema('<div className="bg-pink-50 hover:text-slate-900 border-white">')).toEqual([
      "bg-pink-50",
      "text-slate-900",
      "border-white",
    ]);
  });

  it("NEGATIVO: un gris de texto oscuro no cubre un fondo, y un token propio sin tema se detecta", () => {
    expect(sinTema('<div className="bg-gray-600 text-gray-600 text-tinta">')).toEqual(["bg-gray-600", "text-tinta"]);
  });
});
