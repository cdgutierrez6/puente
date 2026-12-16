import { existsSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { encontrarEmojis, RAIZ } from "@/__tests__/diseno/utiles";
import { encontrarJerga } from "@/content/glosario";
import {
  HOJA_DE_RUTA,
  ORDEN_AREAS,
  ORDEN_ESTADOS,
  TIPOS_QUE_DEMUESTRAN,
  TITULO_AREA,
  URL_REPOSITORIO,
  urlEvidencia,
  type ItemHojaDeRuta,
} from "@/content/hoja-de-ruta";
import HojaDeRutaPage from "../page";

/**
 * INVARIANTES de la hoja de ruta (T2.4): cada ítem enlaza evidencia real, ningún "hecho" se apoya
 * solo en un plan, y el texto no usa jerga ni promete nada. `problemasDeItem` es pura para poder
 * probarla también contra un ítem roto: un invariante que no sabe fallar no protege nada.
 */

function problemasDeItem(item: ItemHojaDeRuta, existe: (ruta: string) => boolean): string[] {
  const problemas: string[] = [];
  if (item.evidencia.length === 0) problemas.push("sin evidencia");
  for (const e of item.evidencia) if (!existe(e.ruta)) problemas.push(`la evidencia no existe: ${e.ruta}`);
  if (item.estado === "hecho" && !item.evidencia.some((e) => TIPOS_QUE_DEMUESTRAN.includes(e.tipo))) {
    problemas.push("marcado como hecho sin evidencia que lo demuestre (un plan no cuenta)");
  }
  const texto = [item.titulo, item.detalle, ...item.evidencia.map((e) => e.etiqueta)].join(" ");
  problemas.push(...encontrarJerga(texto).map((t) => `jerga o promesa: ${t}`));
  if (encontrarEmojis(texto).length > 0) problemas.push("contiene emojis");
  return problemas;
}

const existeEnRepo = (ruta: string) => existsSync(join(RAIZ, ruta));

describe("hoja de ruta: contenido", () => {
  it("tiene ítems en los tres estados", () => {
    for (const estado of ORDEN_ESTADOS) expect(HOJA_DE_RUTA.some((i) => i.estado === estado), estado).toBe(true);
  });

  it("los ids son únicos y cada área existe", () => {
    const ids = HOJA_DE_RUTA.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const i of HOJA_DE_RUTA) expect(Object.keys(TITULO_AREA), i.id).toContain(i.area);
    expect(ORDEN_AREAS.length).toBe(Object.keys(TITULO_AREA).length);
  });

  it.each(HOJA_DE_RUTA.map((i) => [i.id, i] as const))("%s: evidencia real, sin jerga ni promesas", (_id, item) => {
    expect(problemasDeItem(item, existeEnRepo)).toEqual([]);
  });

  it("NEGATIVO: detecta un ítem 'hecho' sin evidencia real, solo con plan, o con una promesa", () => {
    const base: ItemHojaDeRuta = {
      id: "x",
      area: "pedir-ayuda",
      titulo: "Algo",
      estado: "hecho",
      detalle: "Detalle claro.",
      evidencia: [{ tipo: "plan", ruta: "docs/no-existe.md", etiqueta: "Plan" }],
    };
    const p = problemasDeItem(base, existeEnRepo);
    expect(p.some((x) => x.includes("no existe"))).toBe(true);
    expect(p.some((x) => x.includes("un plan no cuenta"))).toBe(true);
    expect(problemasDeItem({ ...base, detalle: "La ayuda en camino llegará pronto." }, () => true)).not.toEqual([]);
  });

  it("urlEvidencia codifica las rutas con corchetes", () => {
    expect(urlEvidencia("src/app/seguimiento/[token]")).toBe(`${URL_REPOSITORIO}/blob/HEAD/src/app/seguimiento/%5Btoken%5D`);
    expect(urlEvidencia("docs/adr/0003-sos-puerta-de-entrada.md")).toBe(`${URL_REPOSITORIO}/blob/HEAD/docs/adr/0003-sos-puerta-de-entrada.md`);
  });
});

describe("/hoja-de-ruta: página", () => {
  const html = renderToStaticMarkup(createElement(HojaDeRutaPage as () => never));

  it("tiene un solo h1, el id para saltar al contenido y recuerda el 123", () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<main id="contenido"');
    expect(html).toContain("123");
  });

  it("muestra cada ítem con su estado en palabras", () => {
    for (const i of HOJA_DE_RUTA) {
      expect(html, i.id).toContain(`id="${i.id}"`);
      expect(html, i.id).toContain(i.titulo.replace(/"/g, "&quot;"));
    }
    for (const palabra of ["Hecho en la demo", "En curso", "No existe todavía"]) expect(html).toContain(palabra);
  });

  it("CADA ítem (incluidos los 'hecho') enlaza a su evidencia en el repositorio", () => {
    const items = html.split("<li ").slice(1);
    expect(items.length).toBe(HOJA_DE_RUTA.length);
    for (const li of items) expect(li, li.slice(0, 40)).toContain(`href="${URL_REPOSITORIO}/blob/HEAD/`);
  });

  it("los enlaces externos abren aparte sin dar acceso a la ventana de origen", () => {
    expect(html).toMatch(/target="_blank" rel="noopener noreferrer"/);
    expect(html).not.toMatch(/target="_blank"(?![^>]*noopener)/);
  });

  it("no promete fechas, no pide dinero y no tiene formularios", () => {
    expect(html).not.toMatch(/<form/i);
    expect(html).not.toMatch(/sponsor|patrocin|donaci/i);
    expect(encontrarJerga(html.replace(/<[^>]+>/g, " "))).toEqual([]);
  });
});
