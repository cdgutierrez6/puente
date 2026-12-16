import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContadorPasos } from "../ContadorPasos";
import { PASO_REVISION, PASO_UBICACION } from "../respuestas";

/**
 * Invariantes que `renderToString` no ve (no corre efectos): el Wizard DEBE sincronizar el país con
 * la URL y DEBE pintar el contador con `ContadorPasos`. Si alguien quita el efecto, el shell vuelve
 * a ofrecer tel:123 con otro país elegido; estos casos lo vuelven build roja.
 */
const wizard = readFileSync(join(process.cwd(), "src/components/solicitar-v2/WizardSolicitud.tsx"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .split(/\r?\n/)
  .filter((l) => !/^\s*\/\//.test(l))
  .join("\n");

describe("WizardSolicitud sincroniza el país con la URL", () => {
  it("publica el país al store del shell y a la URL dentro de un useEffect que depende del país y de ?pais=", () => {
    expect(wizard).toMatch(/useEffect\(\(\) => \{\s*publicarPaisDelAsistente\(r\.pais, window, fijarPaisActivo\);\s*\}, \[r\.pais, paisEnUrl\]\)/);
  });
  it("suelta el país del store solo al desmontar (efecto con dependencias vacías)", () => {
    expect(wizard).toMatch(/useEffect\(\(\) => \(\) => retirarPaisDelAsistente\(fijarPaisActivo\), \[\]\)/);
  });
  it("lee ?pais= del router para re-sincronizar si la URL lo pierde", () => {
    expect(wizard).toMatch(/useSearchParams\(\)\?\.get\("pais"\)/);
  });
  it("el enlace 'Escribir en vez de elegir' propaga el país (si no, el shell vuelve al 123 al desmontarse el asistente)", () => {
    expect(wizard).toContain("href={hrefConPais(HREF_FORMULARIO_ESCRITO, r.pais)}");
  });
  it("el contador sale de ContadorPasos (no de BarraPasos con el paso interno)", () => {
    expect(wizard).toContain("<ContadorPasos paso={paso} modoDemo={modoDemo} />");
    expect(wizard).not.toContain("<BarraPasos");
  });
});

describe("ContadorPasos (D2)", () => {
  const texto = (paso: number, modoDemo: boolean) =>
    renderToString(createElement(ContadorPasos, { paso: paso as never, modoDemo }));
  it("demo: la revisión (paso interno 5) se muestra 'Paso 4 de 5', sin salto", () => {
    expect(texto(PASO_REVISION, true)).toContain("Paso 4 de 5");
  });
  it("no demo: la revisión sigue siendo 'Paso 5 de 6' y la ubicación 'Paso 4 de 6'", () => {
    expect(texto(PASO_REVISION, false)).toContain("Paso 5 de 6");
    expect(texto(PASO_UBICACION, false)).toContain("Paso 4 de 6");
  });
});
