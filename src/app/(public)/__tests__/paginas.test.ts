import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn(() => true) }));
vi.mock("@/lib/modo", () => modo);
vi.mock("@/app/(auth)/ingresar/demo-acciones", () => ({ entrarComoDemo: vi.fn() }));

import Home from "../page";
import DemoPage from "../demo/page";
import ConfianzaPage from "../confianza/page";
import FaqPage from "../preguntas-frecuentes/page";
import RecursosPage from "../recursos/page";
import { PUNTOS_PILOTO } from "@/content/estado-piloto";

const render = (c: () => unknown) => renderToStaticMarkup(createElement(c as () => never));

beforeEach(() => modo.esModoDemo.mockReturnValue(true));

describe("home", () => {
  it("conserva los 2 CTA originales y tiene un solo h1", () => {
    const out = render(Home);
    expect(out).toMatch(/href="\/solicitar"[^>]*>🆘 Pedir ayuda/);
    expect(out).toMatch(/href="\/mapa"[^>]*>🗺️ Ver el mapa/);
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
  });

  it("incluye respuesta directa, cómo funciona, confianza, roles y FAQ", () => {
    const out = render(Home);
    for (const t of ["Cómo funciona", "Por qué puedes confiar", "¿Cuál es tu caso?", "Dudas frecuentes", "no reemplaza al 123"]) {
      expect(out).toContain(t);
    }
    expect(out.match(/<details/g)?.length).toBeGreaterThanOrEqual(4);
    expect(out).toContain('href="/confianza#estado-del-piloto"');
  });

  it("en demo muestra el recorrido; fuera de demo no lo monta", () => {
    expect(render(Home)).toContain("Recorre Puente en 60 segundos");
    modo.esModoDemo.mockReturnValue(false);
    expect(render(Home)).not.toContain("Recorre Puente en 60 segundos");
  });

  it("el main tiene id para el enlace 'saltar al contenido'", () => {
    expect(render(Home)).toContain('<main id="contenido"');
  });
});

describe("/demo", () => {
  it("renderiza el recorrido en demo", () => {
    expect(render(DemoPage)).toContain("Paso 1 de 5");
  });

  it("responde 404 fuera de demo", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(() => render(DemoPage)).toThrow();
  });
});

describe("/confianza#estado-del-piloto", () => {
  it("expone el ancla y lista todos los puntos con su estado en palabras", () => {
    const out = render(ConfianzaPage);
    expect(out).toContain('id="estado-del-piloto"');
    for (const p of PUNTOS_PILOTO) expect(out).toContain(p.titulo);
    expect(out).toContain("Pendiente");
    expect(out).toContain("Listo");
  });
});

describe("enlaces tel: de las páginas públicas", () => {
  it.each([
    ["home", Home],
    ["demo", DemoPage],
    ["confianza", ConfianzaPage],
    ["preguntas", FaqPage],
    ["recursos", RecursosPage],
  ] as const)("%s: todo enlace tel: tiene nombre accesible que dice que es una llamada", (_n, pagina) => {
    const anclas = render(pagina).match(/<a [^>]*href="tel:[^"]*"[^>]*>[\s\S]*?<\/a>/g) ?? [];
    // Dos formas válidas: aria-label, o texto "Llamar" dentro del enlace (sr-only). Esta última es la que
    // exige WCAG 2.5.3 en /recursos: un aria-label reemplazaría el texto visible y dejaría de contenerlo.
    for (const a of anclas) expect(a).toMatch(/aria-label=|Llamar/);
  });

  it("recursos: hay al menos un tel: (la prueba no es vacía)", () => {
    expect(render(RecursosPage).match(/href="tel:/g)?.length).toBeGreaterThan(3);
  });
});

describe("accesibilidad estática de las páginas", () => {
  it.each([
    ["home", Home],
    ["confianza", ConfianzaPage],
    ["preguntas", FaqPage],
    ["recursos", RecursosPage],
  ] as const)("%s: main con id=contenido y sin texto de 10-11 px", (_n, pagina) => {
    const out = render(pagina);
    expect(out).toContain('<main id="contenido"');
    expect(out).not.toMatch(/text-\[1[01]px\]/);
  });
});
