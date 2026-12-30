import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn(() => true) }));
vi.mock("@/lib/modo", () => modo);

import ParaEmpresasPage from "../page";
import {
  APOYO_NO_DA_ACCESO,
  CASOS_SECTOR,
  MINUTOS_EVALUACION,
  PASOS_EVALUACION,
  ROTULO_HIPOTESIS,
  textosDeLaPagina,
} from "@/content/empresas";
import { encontrarJerga } from "@/content/glosario";

const html = () => renderToStaticMarkup(createElement(ParaEmpresasPage as () => never));
/** Texto visible aproximado: sin etiquetas. */
const soloTexto = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

/**
 * INVARIANTE: sin logos ni testimonios. Hoy no existen; mostrarlos (o insinuarlos) sería
 * inventar prueba social. Si algún día hay un aliado real con permiso escrito, esta lista se
 * cambia a propósito en una revisión, no se esquiva.
 */
const PROHIBIDO_PRUEBA_SOCIAL: readonly RegExp[] = [
  /\blogos?\b/i,
  /testimonio/i,
  /nuestros clientes/i,
  /conf[ií]an en (nosotros|puente)/i,
  /empresas que (nos )?(usan|conf)/i,
  /\bclientes? (satisfech|feliz)/i,
  /<img/i,
  // Los iconos de Aviso son decorativos (aria-hidden); un SVG con significado sería un logo.
  /<svg(?![^>]*aria-hidden="true")/i,
];

beforeEach(() => modo.esModoDemo.mockReturnValue(true));

describe("/para-empresas: sin logos ni testimonios", () => {
  it.each(PROHIBIDO_PRUEBA_SOCIAL.map((r) => [String(r), r] as const))("el HTML no contiene %s", (_n, re) => {
    expect(html()).not.toMatch(re);
  });

  it("NEGATIVO: el detector sí atrapa un testimonio y un logo", () => {
    expect(PROHIBIDO_PRUEBA_SOCIAL.some((r) => r.test("Testimonio de Ana"))).toBe(true);
    expect(PROHIBIDO_PRUEBA_SOCIAL.some((r) => r.test('<img src="/aseguradora.png">'))).toBe(true);
  });
});

describe("/para-empresas: casos por sector son hipótesis", () => {
  it("hay sectores y todos están marcados como hipótesis", () => {
    expect(CASOS_SECTOR.length).toBeGreaterThanOrEqual(3);
    for (const c of CASOS_SECTOR) expect(c.estado).toBe("hipotesis");
  });

  it("la página rotula cada sector y dice que no son clientes", () => {
    const out = html();
    expect(out.split(ROTULO_HIPOTESIS).length - 1).toBeGreaterThanOrEqual(CASOS_SECTOR.length);
    expect(soloTexto(out)).toContain("no clientes");
  });

  it("cada hipótesis dice qué la descartaría (es falsable)", () => {
    for (const c of CASOS_SECTOR) expect(c.paraDescartarla.length).toBeGreaterThan(10);
  });
});

describe("/para-empresas: el patrocinio no da acceso a casos", () => {
  it("el texto explícito aparece y cubre acceso, atención y datos", () => {
    const texto = soloTexto(html());
    expect(texto).toContain(APOYO_NO_DA_ACCESO);
    expect(APOYO_NO_DA_ACCESO).toMatch(/no da acceso a casos ni a datos/);
    expect(APOYO_NO_DA_ACCESO).toMatch(/no cambia a quién se atiende primero/);
  });
});

describe("/para-empresas: honestidad y do no harm", () => {
  it("los pasos de 'Evalúa en 1 hora' suman exactamente 60 minutos", () => {
    expect(MINUTOS_EVALUACION).toBe(60);
    expect(PASOS_EVALUACION.length).toBeGreaterThanOrEqual(4);
  });

  it("dice que no reemplaza al 123 y que hoy no hay datos reales", () => {
    const texto = soloTexto(html());
    expect(texto).toContain("ni reemplaza al 123");
    expect(texto).toContain("sin datos reales");
  });

  it("ningún texto promete rescate, tiempos ni usa jerga prohibida", () => {
    for (const t of textosDeLaPagina()) expect(encontrarJerga(t), t).toEqual([]);
  });

  it("no hay cifras de impacto: ningún número seguido de personas/casos/ayudados", () => {
    expect(soloTexto(html())).not.toMatch(/\d[\d.,]*\s*(personas|familias|casos|vidas|clientes|usuarios)\b/i);
  });

  it("los enlaces externos abren con noopener y no hay formularios", () => {
    const out = html();
    const externos = out.match(/<a [^>]*target="_blank"[^>]*>/g) ?? [];
    expect(externos.length).toBeGreaterThan(0);
    for (const a of externos) expect(a).toContain("noopener");
    expect(out).not.toContain("<form");
  });

  it("el enlace a la demostración solo existe en modo demo (fuera responde 404)", () => {
    expect(html()).toContain('href="/demo"');
    expect(html()).toContain('href="/demo/panel"'); // el paso 2 lleva directo al panel de ejemplo
    modo.esModoDemo.mockReturnValue(false);
    expect(html()).not.toContain('href="/demo"');
    expect(html()).not.toContain('href="/demo/panel"');
  });

  it("no pone enlaces a patrocinio dentro de rutas de emergencia: aquí solo /apoyar, una vez por sección de apoyo", () => {
    const out = html();
    expect(out).toContain('href="/apoyar"');
    expect(out).not.toMatch(/github\.com\/sponsors/);
  });

  it("tiene un solo h1 y el id del main para saltar al contenido", () => {
    const out = html();
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain('<main id="contenido"');
  });
});
