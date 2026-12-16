import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { encontrarJerga, frasesLargas } from "@/content/glosario";
import { TODOS_LOS_TEXTOS_PREPARA } from "../textos";

const CARPETA = join(__dirname, "..");
const PAGINA = join(__dirname, "../../../app/(public)/recursos/prepara-tu-telefono/page.tsx");
const fuentes = readdirSync(CARPETA)
  .filter((f) => /\.(ts|tsx)$/.test(f))
  .map((f) => [f, readFileSync(join(CARPETA, f), "utf8")] as const);

describe("textos de 'Prepara tu teléfono'", () => {
  it("sin jerga ni promesas de rescate o tiempos", () => {
    expect(TODOS_LOS_TEXTOS_PREPARA.flatMap((t) => encontrarJerga(t))).toEqual([]);
  });

  it("frases cortas (lectura fácil)", () => {
    expect(TODOS_LOS_TEXTOS_PREPARA.flatMap((t) => frasesLargas(t, 30))).toEqual([]);
  });

  it("NO promete que funcionará sin red mientras no exista el service worker (D4)", () => {
    const todo = TODOS_LOS_TEXTOS_PREPARA.join(" ").toLowerCase();
    expect(todo).not.toMatch(/funcionar?[aá]?\w* sin (red|internet|conexi)/);
    expect(todo).not.toMatch(/(disponible|abre|abrir[aá]?) sin (red|internet|conexi)/);
    expect(todo).toContain("todavía no se guarda sola");
  });

  it("dice que Puente no es el servicio de emergencias ni asegura que alguien llegue", () => {
    expect(TODOS_LOS_TEXTOS_PREPARA.join(" ")).toContain("no puede asegurar que alguien llegue");
  });

  it("ningún archivo de la función usa patrocinio, formularios, ubicación ni peticiones", () => {
    const paginas = [...fuentes, ["page.tsx", readFileSync(PAGINA, "utf8")] as const];
    for (const [nombre, codigo] of paginas) {
      if (nombre.endsWith("textos.ts")) continue;
      const sinComentarios = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      expect(sinComentarios, nombre).not.toMatch(/patrocin|sponsor|donaci|<form|geolocation|fetch\(|navigator\.|"use client"/i);
    }
  });

  it("ningún componente reescribe un consejo: los textos de consejo viven solo en la fuente", () => {
    const consejos = readFileSync(join(__dirname, "../../../content/guias/consejos/CO/atrapado.ts"), "utf8");
    const frase = /textoCorto: "([^"]+)"/g;
    const cortos = [...consejos.matchAll(frase)].map((m) => m[1]).slice(0, 5);
    expect(cortos).toHaveLength(5);
    for (const [nombre, codigo] of fuentes) {
      if (nombre === "textos.ts") continue;
      for (const c of cortos) expect(codigo, `${nombre} repite «${c}»`).not.toContain(c);
    }
    for (const c of cortos) expect(readFileSync(join(CARPETA, "textos.ts"), "utf8")).not.toContain(c);
  });
});
