import { existsSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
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

/**
 * INVARIANTE ANTI-DESACTUALIZACIÓN: ruta pública que existe en src/app -> ítem(s) que la cubren.
 * Si la ruta existe, ese ítem no puede figurar como "no-existe". Una ruta nueva sin ítem no falla
 * (no todas son una función de la hoja), pero quien quiera cubrirla la añade aquí.
 */
export const RUTAS_PUBLICAS_A_ITEM: Readonly<Record<string, string>> = {
  "src/app/(public)/solicitar/page.tsx": "solicitud-de-ayuda",
  "src/app/seguimiento/[token]/page.tsx": "seguimiento-del-caso",
  "src/app/seguimiento/page.tsx": "seguimiento-del-caso",
  "src/app/(public)/sos/page.tsx": "pantalla-sos",
  "src/app/(public)/sos/atrapado/page.tsx": "pantalla-sos",
  "src/app/(public)/sos/cerca/page.tsx": "pantalla-sos",
  "src/app/(public)/mapa/page.tsx": "mapa-por-zona",
  "src/app/panel/page.tsx": "panel-de-coordinacion",
  "src/app/(public)/apoyar/page.tsx": "paginas-de-apoyo-y-empresas",
  "src/app/(public)/para-empresas/page.tsx": "paginas-de-apoyo-y-empresas",
};

/**
 * Páginas que NO se mapean a un ítem de la hoja de ruta, cada una con su motivo escrito. Una página nueva
 * tiene que entrar en RUTAS_PUBLICAS_A_ITEM o aquí: así nadie añade una pantalla sin decidir si la hoja la cubre.
 */
export const RUTAS_EXENTAS: Readonly<Record<string, string>> = {
  "src/app/(auth)/ingresar/page.tsx": "acceso a organizaciones: lo cubre el ítem del panel indirectamente, no tiene ítem propio",
  "src/app/(public)/ayudar/page.tsx": "pantalla para quien quiere ayudar: aún sin ítem propio en la hoja",
  "src/app/(public)/ayudar/registro/page.tsx": "registro de quien ayuda: aún sin ítem propio en la hoja",
  "src/app/(public)/buscar-persona/page.tsx": "búsqueda de personas: aún sin ítem propio en la hoja",
  "src/app/(public)/confianza/page.tsx": "página informativa de confianza: no es una función de la hoja",
  "src/app/(public)/demo/page.tsx": "recorrido de la demostración: no es una función de la hoja",
  "src/app/(public)/demo/panel/page.tsx": "panel de demostración: lo cubre el ítem del panel",
  "src/app/(public)/en-tu-celular/page.tsx": "ajustes de la app instalada: aún sin ítem propio en la hoja",
  "src/app/(public)/hoja-de-ruta/page.tsx": "es la propia hoja de ruta",
  "src/app/(public)/page.tsx": "portada del sitio: no es una función de la hoja",
  "src/app/(public)/preguntas-frecuentes/page.tsx": "página informativa: no es una función de la hoja",
  "src/app/(public)/recursos/[amenaza]/page.tsx": "guías de recursos: no es una función de la hoja",
  "src/app/(public)/recursos/page.tsx": "guías de recursos: no es una función de la hoja",
  "src/app/(public)/recursos/prepara-tu-telefono/page.tsx": "guía de recursos: no es una función de la hoja",
  "src/app/(public)/sos/atrapado/dictar/page.tsx": "paso de la guía de SOS: lo cubre el ítem de la pantalla de SOS",
  "src/app/(public)/sos/atrapado/ubicacion/page.tsx": "paso de la guía de SOS: lo cubre el ítem de la pantalla de SOS",
  "src/app/(public)/transparencia/page.tsx": "página de transparencia: no es una función de la hoja",
  "src/app/panel/organizaciones/page.tsx": "subpágina del panel: la cubre el ítem del panel",
  "src/app/panel/relay/[sesionId]/page.tsx": "subpágina del panel: la cubre el ítem del panel",
  "src/app/panel/sugerencias/page.tsx": "subpágina del panel: la cubre el ítem del panel",
  "src/app/panel/tablero/page.tsx": "subpágina del panel: la cubre el ítem del panel",
  "src/app/panel/zonas/page.tsx": "subpágina del panel: la cubre el ítem del panel",
};

/** Todos los page.tsx bajo src/app, con rutas relativas a la raíz y separador "/". */
function paginasDelRepo(dir = join(RAIZ, "src/app")): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : paginasDelRepo(ruta);
    return e.name === "page.tsx" ? [relative(RAIZ, ruta).split(sep).join("/")] : [];
  });
}

/** Pura: páginas que no están ni en el mapa ni en las exentas. */
function paginasSinDecision(paginas: readonly string[], mapa: Readonly<Record<string, string>>, exentas: Readonly<Record<string, string>>): string[] {
  return paginas.filter((p) => !(p in mapa) && !(p in exentas));
}

/** Pura: devuelve un mensaje por cada ruta existente cuyo ítem falta o figura como "no-existe". */
function rutasDesactualizadas(
  mapa: Readonly<Record<string, string>>,
  existe: (ruta: string) => boolean,
  items: readonly ItemHojaDeRuta[],
): string[] {
  const problemas: string[] = [];
  for (const [ruta, id] of Object.entries(mapa)) {
    if (!existe(ruta)) continue;
    const item = items.find((i) => i.id === id);
    if (!item) problemas.push(`la ruta ${ruta} existe pero su ítem "${id}" no está en la hoja de ruta`);
    else if (item.estado === "no-existe") {
      problemas.push(`la ruta ${ruta} existe pero el ítem "${id}" dice "no existe": corrige src/content/hoja-de-ruta.ts`);
    }
  }
  return problemas;
}

describe("hoja de ruta: no queda desactualizada respecto a las rutas reales", () => {
  it("ninguna ruta pública que existe figura como 'no existe'", () => {
    expect(rutasDesactualizadas(RUTAS_PUBLICAS_A_ITEM, existeEnRepo, HOJA_DE_RUTA)).toEqual([]);
  });

  it("las rutas del mapa existen de verdad (el mapa no apunta al vacío)", () => {
    for (const ruta of Object.keys(RUTAS_PUBLICAS_A_ITEM)) expect(existeEnRepo(ruta), ruta).toBe(true);
  });

  it("toda página de src/app está en el mapa o exenta con motivo (una ruta nueva sin decisión rompe la build)", () => {
    const paginas = paginasDelRepo();
    expect(paginas.length).toBeGreaterThan(10);
    expect(paginasSinDecision(paginas, RUTAS_PUBLICAS_A_ITEM, RUTAS_EXENTAS)).toEqual([]);
  });

  it("las exentas existen, tienen motivo y no están también en el mapa", () => {
    for (const [ruta, motivo] of Object.entries(RUTAS_EXENTAS)) {
      expect(existeEnRepo(ruta), ruta).toBe(true);
      expect(motivo.trim().length, ruta).toBeGreaterThan(10);
      expect(ruta in RUTAS_PUBLICAS_A_ITEM, ruta).toBe(false);
    }
  });

  it("NEGATIVO: una página nueva sin decisión se detecta", () => {
    expect(paginasSinDecision(["src/app/(public)/nueva/page.tsx"], RUTAS_PUBLICAS_A_ITEM, RUTAS_EXENTAS)).toEqual(["src/app/(public)/nueva/page.tsx"]);
  });

  it("NEGATIVO: falla con mensaje claro si una ruta existe y su ítem dice 'no existe'", () => {
    const roto = HOJA_DE_RUTA.map((i) => (i.id === "pantalla-sos" ? { ...i, estado: "no-existe" as const } : i));
    const p = rutasDesactualizadas(RUTAS_PUBLICAS_A_ITEM, existeEnRepo, roto);
    expect(p.length).toBeGreaterThan(0);
    expect(p[0]).toContain("existe pero el ítem");
    expect(rutasDesactualizadas({ "x/y.tsx": "no-hay" }, () => true, HOJA_DE_RUTA)[0]).toContain("no está en la hoja");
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
    for (const palabra of ["Hecho, sin datos reales", "En curso", "No existe todavía"]) expect(html).toContain(palabra);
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
