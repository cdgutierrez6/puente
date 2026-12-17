import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CabeceraPublica } from "../CabeceraPublica";
import { EnlaceSaltar, ID_CONTENIDO } from "../EnlaceSaltar";

const RAIZ = process.cwd();
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

function archivosTsx(dir: string): string[] {
  return readdirSync(join(RAIZ, dir)).flatMap((nombre) => {
    const ruta = `${dir}/${nombre}`;
    if (nombre === "__tests__") return [];
    if (statSync(join(RAIZ, ruta)).isDirectory()) return archivosTsx(ruta);
    return /\.tsx$/.test(nombre) ? [ruta] : [];
  });
}

describe("Saltar al contenido (WCAG 2.4.1)", () => {
  it("apunta al id compartido y es el texto que el teclado anuncia", () => {
    const html = renderToStaticMarkup(createElement(EnlaceSaltar));
    expect(html).toContain(`href="#${ID_CONTENIDO}"`);
    expect(html).toContain("Saltar al contenido");
    // Oculto hasta recibir el foco: visible siempre sería ruido; oculto del todo (display:none) no sería enfocable.
    expect(html).toContain("sr-only");
    expect(html).toContain("focus:not-sr-only");
  });

  it("TODO <main> de las superficies públicas declara el id destino (si no, el enlace no lleva a ninguna parte)", () => {
    const archivos = [
      ...archivosTsx("src/app/(public)"),
      ...archivosTsx("src/app/(auth)"),
      ...archivosTsx("src/app/seguimiento"),
      ...archivosTsx("src/components/solicitar"),
    ];
    const sinId: string[] = [];
    let total = 0;
    for (const f of archivos) {
      for (const m of leer(f).matchAll(/<main\b[^>]*>/g)) {
        total++;
        if (!m[0].includes(`id="${ID_CONTENIDO}"`)) sinId.push(`${f}: ${m[0].slice(0, 50)}`);
      }
    }
    expect(total, "la búsqueda no encontró ningún <main>: el test estaría vacío").toBeGreaterThan(10);
    expect(sinId).toEqual([]);
  });
});

describe("Saltar al contenido: lugar único y primero", () => {
  it("el layout raíz lo monta ANTES del aviso de demo (si no, el primer Tab cae en los enlaces del aviso)", () => {
    const f = leer("src/app/layout.tsx");
    expect(f.indexOf("<EnlaceSaltar />")).toBeGreaterThanOrEqual(0);
    expect(f.indexOf("<EnlaceSaltar />")).toBeLessThan(f.indexOf("<DemoBanner />"));
  });

  it.each(["src/components/BandasPublicas.tsx", "src/components/shell-v2/ShellV2.tsx"])("%s no lo repite", (f) => {
    expect(leer(f)).not.toContain("<EnlaceSaltar");
  });
});

describe("Cabecera pública", () => {
  it("lleva un enlace a Inicio con nombre accesible", () => {
    const html = renderToStaticMarkup(createElement(CabeceraPublica));
    expect(html).toContain("<header");
    expect(html).toMatch(/<a [^>]*href="\/"/);
    expect(html).toContain('aria-label="Puente: ir al inicio"');
  });
});

describe("BandasPublicas: orden y presencia en los tres layouts públicos", () => {
  it("123 → simulacro → cabecera (el 123 antes que la cabecera, a propósito)", () => {
    const f = leer("src/components/BandasPublicas.tsx");
    const orden = ["<SafetyBanner", "<SimulacroBanner", "<CabeceraPublica"].map((t) => f.indexOf(t));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it.each(["src/app/(public)/layout.tsx", "src/app/(auth)/layout.tsx", "src/app/seguimiento/layout.tsx"])(
    "%s monta BandasPublicas",
    (layout) => {
      expect(leer(layout)).toContain("<BandasPublicas />");
    },
  );
});
