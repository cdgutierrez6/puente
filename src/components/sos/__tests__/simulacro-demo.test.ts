import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  CODIGO_UBICACION_EJEMPLO,
  PASOS_SIMULACRO,
  ROTULO_EJERCICIO,
  TEXTO_EJERCICIO_NO_GUARDA,
  moverPaso,
} from "../SimulacroDemo";

/**
 * El simulacro de /sos promete (en su comentario) no tocar red, almacenamiento, sensores ni
 * marcado. Un comentario que lo afirma sin prueba puede mentir en el próximo cambio: aquí se
 * convierte en build roja.
 */
const FUENTE = readFileSync(join(__dirname, "..", "SimulacroDemo.tsx"), "utf8");
// Se quitan los comentarios: el archivo explica justamente lo que NO hace.
const CODIGO = FUENTE.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const PROHIBIDO: ReadonlyArray<readonly [string, RegExp]> = [
  ["fetch", /\bfetch\s*\(/],
  ["XMLHttpRequest", /XMLHttpRequest/],
  ["sendBeacon", /sendBeacon/],
  ["localStorage", /localStorage/],
  ["sessionStorage", /sessionStorage/],
  ["indexedDB", /indexedDB/],
  ["document.cookie", /document\.cookie/],
  ["geolocation", /geolocation/],
  ["enlace tel:", /tel:/],
];

describe("SimulacroDemo no toca red, almacenamiento, sensores ni marcado", () => {
  it.each(PROHIBIDO)("sin %s", (_nombre, patron) => {
    expect(CODIGO).not.toMatch(patron);
  });
});

describe("textos del simulacro", () => {
  const textos = [
    ROTULO_EJERCICIO,
    TEXTO_EJERCICIO_NO_GUARDA,
    ...PASOS_SIMULACRO.flatMap((p) => [p.titulo, p.cuerpo, p.ejemplo ?? ""]),
  ].join("\n");

  it("no promete rescate, tiempos ni ayuda en camino", () => {
    expect(textos).not.toMatch(/ayuda en camino|en camino|minutos|llegar[áa]n?\b|te rescat|rescatar[áe]/i);
  });

  it("el primer paso es llamar a la línea de emergencias", () => {
    expect(PASOS_SIMULACRO[0].cuerpo).toContain("123");
  });

  it("el código de ejemplo está rotulado como ejemplo", () => {
    expect(CODIGO_UBICACION_EJEMPLO).toMatch(/ejemplo/i);
  });

  it("no habla de patrocinio ni donaciones", () => {
    expect(textos).not.toMatch(/patrocin|donar|donaci|sponsor/i);
  });
});

describe("moverPaso", () => {
  it("no se sale del rango 0..n-1", () => {
    expect(moverPaso(0, -1, 3)).toBe(0);
    expect(moverPaso(2, 1, 3)).toBe(2);
    expect(moverPaso(1, 1, 3)).toBe(2);
    expect(moverPaso(1, -1, 3)).toBe(0);
  });
});
