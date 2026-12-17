import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  RAIZ,
  contraste,
  cuerpoDeBloque,
  evaluarPares,
  leer,
  tokensDeBloque,
  type ParContraste,
  type Tokens,
} from "./utiles";

/**
 * INVARIANTE: los colores v2 cumplen contraste WCAG en TODOS los temas, y los dos bloques
 * oscuros (atributo y media query) declaran exactamente lo mismo. Los números del informe 10
 * se RECALCULAN aquí desde globals.css: si alguien cambia un hex, la build se pone roja en
 * vez de que el comentario del CSS siga diciendo una cifra que ya no es cierta.
 */

const css = leer(join(RAIZ, "src/app/globals.css"));
const BASE = tokensDeBloque(cuerpoDeBloque(css, "@theme static"));

/** Un tema = base + lo que sobrescribe (igual que la cascada: lo no declarado se hereda). */
const tema = (encabezado: string): Tokens => ({ ...BASE, ...tokensDeBloque(cuerpoDeBloque(css, encabezado)) });

/** El bloque @media va ANIDADO: se extrae el cuerpo del @media y de ahí el selector interno. */
const temaEnMedia = (media: string, selector: string): Tokens =>
  ({ ...BASE, ...tokensDeBloque(cuerpoDeBloque(cuerpoDeBloque(css, media), selector)) });

const TEMAS: Record<string, Tokens> = {
  claro: BASE,
  oscuro: tema('html[data-ui="v2"][data-tema="oscuro"]'),
  "alto contraste": tema('html[data-ui="v2"][data-contraste="alto"]'),
};

const FONDOS = ["--color-papel", "--color-hueso"] as const;

/** Pares que se leen como TEXTO (4,5:1) y como borde/ícono de control (3:1). */
const PARES: readonly ParContraste[] = [
  ...FONDOS.flatMap((fondo): ParContraste[] => [
    { texto: "--color-tinta-2", fondo, minimo: 7 },
    { texto: "--color-tinta-suave-2", fondo, minimo: 4.5 },
    { texto: "--color-accion", fondo, minimo: 4.5 },
    { texto: "--color-emergencia-texto", fondo, minimo: 4.5 },
    { texto: "--color-ok", fondo, minimo: 4.5 },
    { texto: "--color-info", fondo, minimo: 4.5 },
    { texto: "--color-linea", fondo, minimo: 3 },
    { texto: "--color-emergencia", fondo, minimo: 3 },
  ]),
  { texto: "--color-sobre-accion", fondo: "--color-accion", minimo: 4.5 },
  { texto: "--color-sobre-accion", fondo: "--color-accion-hover", minimo: 4.5 },
  { texto: "--color-sobre-emergencia", fondo: "--color-emergencia", minimo: 4.5 },
  { texto: "--color-sobre-emergencia", fondo: "--color-emergencia-profundo", minimo: 4.5 },
  { texto: "--color-aviso", fondo: "--color-aviso-fondo", minimo: 4.5 },
];

describe("contraste de los tokens v2", () => {
  it.each(Object.entries(TEMAS))("tema %s: todos los pares cumplen WCAG", (_nombre, tokens) => {
    expect(evaluarPares(tokens, PARES)).toEqual([]);
  });

  /** Cifras del informe 10 (6.2). `toBeGreaterThanOrEqual` con el valor redondeado hacia abajo. */
  it("tema claro: las cifras del informe 10 se recalculan igual", () => {
    expect(contraste(BASE["--color-tinta-2"], BASE["--color-papel"])).toBeGreaterThanOrEqual(16.2);
    expect(contraste(BASE["--color-accion"], BASE["--color-papel"])).toBeGreaterThanOrEqual(7.9);
    expect(contraste("#ffffff", BASE["--color-accion"])).toBeGreaterThanOrEqual(8.4);
    expect(contraste("#ffffff", BASE["--color-emergencia"])).toBeGreaterThanOrEqual(6.5);
  });

  it("alto contraste: el texto es negro sobre blanco (21:1)", () => {
    const t = TEMAS["alto contraste"];
    expect(contraste(t["--color-tinta-2"], t["--color-papel"])).toBeCloseTo(21, 0);
  });

  // Casos negativos: el evaluador tiene que rechazar colores malos y tokens que no existen.
  it("NEGATIVO: un gris claro sobre papel se rechaza", () => {
    const roto = { ...BASE, "--color-tinta-suave-2": "#a8a49a" };
    expect(evaluarPares(roto, PARES).join("\n")).toContain("--color-tinta-suave-2");
  });

  it("NEGATIVO: un rojo de emergencia demasiado claro se rechaza (texto blanco encima)", () => {
    const roto = { ...BASE, "--color-emergencia": "#ff6b5e" };
    expect(evaluarPares(roto, PARES).join("\n")).toContain("--color-sobre-emergencia");
  });

  it("NEGATIVO: un token que desaparece rompe la prueba en vez de saltársela", () => {
    const sinPapel = { ...BASE };
    delete sinPapel["--color-papel"];
    expect(() => evaluarPares(sinPapel, PARES)).toThrow(/Falta el token/);
  });

  it("NEGATIVO: contraste conocido (blanco/negro 21:1, gris 777 sobre blanco < 4,5)", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contraste("#777777", "#ffffff")).toBeLessThan(4.5);
  });
});

describe("paridad de los bloques duplicados de globals.css", () => {
  it("modo oscuro: el atributo y el 'automático' por media query declaran lo mismo", () => {
    const porAtributo = TEMAS.oscuro;
    const porMedia = temaEnMedia("@media (prefers-color-scheme: dark)", 'html[data-ui="v2"][data-apariencia="auto"]:not([data-contraste])');
    expect(porMedia).toEqual(porAtributo);
  });

  it("alto contraste: el atributo y el media query (prefers-contrast) declaran lo mismo", () => {
    const porAtributo = TEMAS["alto contraste"];
    const porMedia = temaEnMedia("@media (prefers-contrast: more)", 'html[data-ui="v2"][data-apariencia="auto"]');
    expect(porMedia).toEqual(porAtributo);
  });

  it("NEGATIVO: si una copia se desincroniza, la comparación lo ve", () => {
    const desfasado = { ...TEMAS.oscuro, "--color-accion": "#000000" };
    expect(desfasado).not.toEqual(TEMAS.oscuro);
  });

  it("NEGATIVO: el extractor falla si el bloque no existe (no compara vacío con vacío)", () => {
    expect(() => cuerpoDeBloque(css, "@media (prefers-nada: raro)")).toThrow(/No existe el bloque/);
  });
});
