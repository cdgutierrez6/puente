import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieActual = vi.hoisted(() => ({ valor: undefined as string | undefined }));
const ui = vi.hoisted(() => ({ v2: false }));
const guardada = vi.hoisted(() => ({ llamadas: [] as unknown[][] }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (n === "puente_apariencia" && cookieActual.valor ? { name: n, value: cookieActual.valor } : undefined),
    set: (...a: unknown[]) => void guardada.llamadas.push(a),
  }),
}));
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => ui.v2, versionUi: () => (ui.v2 ? "v2" : "v1") }));
const nav = vi.hoisted(() => ({ ruta: null as string | null }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => nav.ruta,
}));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("@/components/SimulacroBanner", () => ({ SimulacroBanner: () => null }));

import { SafetyBanner } from "@/components/SafetyBanner";
import PublicLayout from "@/app/(public)/layout";
import { fijarApariencia } from "../acciones";
import { Apariencia } from "../Apariencia";
import { COOKIE_APARIENCIA, OPCIONES_APARIENCIA, leerApariencia } from "../temas";
import { BarraEmergencia } from "../BarraEmergencia";
import { NUMERO_EMERGENCIA_SHELL, numeroDelShellPara, numeroSoloValeEnColombia } from "../numero-del-shell";
import { RUTA_CAMBIAR_PAIS } from "@/content/emergencia/cambiar-pais";
import { BarraInferior } from "../BarraInferior";
import { CabeceraV2 } from "../CabeceraV2";
import { ENLACES_RAPIDOS, GRUPOS_MENU, esRutaActiva, esRutaPersonaAfectada, pestanasInferiores, rutaMiCaso } from "../navegacion";

const RAIZ = process.cwd();
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");
const html = (el: ReactNode) => renderToStaticMarkup(el as never);
const texto = (marcado: string) => marcado.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

async function renderAsync(el: ReactNode): Promise<string> {
  const flujo = await renderToReadableStream(el as never);
  await flujo.allReady;
  return new Response(flujo).text();
}

beforeEach(() => {
  cookieActual.valor = undefined;
  ui.v2 = false;
  guardada.llamadas = [];
});

describe("BarraEmergencia (reemplazo visual de SafetyBanner)", () => {
  it("conserva rol, nombre, tel: y texto de v1: no pueden divergir sin que el build lo note", () => {
    const v1 = html(createElement(SafetyBanner));
    const v2 = html(createElement(BarraEmergencia));
    expect(v2).toContain('role="region"');
    expect(v2).toContain('aria-label="Aviso de seguridad"');
    expect(v2).toContain('href="tel:123"');
    expect(texto(v2)).toBe(texto(v1));
  });

  it("el número sale del registro de emergencias y hoy es el 123", () => {
    expect(NUMERO_EMERGENCIA_SHELL).toBe("123");
  });

  it("fuera de Colombia el shell NUNCA ofrece el 123 como si fuera local: usa 112 en /sos?pais=XX", () => {
    for (const ruta of ["/sos", "/sos/atrapado", "/sos/cerca"]) {
      expect(numeroDelShellPara("ZZ"), ruta).toBe("112");
      expect(numeroDelShellPara("FR"), ruta).toBe("112");
    }
  });

  it("sin país o con CO el shell sigue en 123; un valor inválido presente es 112 (igual en /sos y /solicitar); el país manda en cualquier ruta", () => {
    expect(numeroDelShellPara(null)).toBe("123");
    expect(numeroDelShellPara("co")).toBe("123");
    // Antes este test fijaba "basura" => 123 en /sos: era la divergencia con /solicitar (112). Ahora una
    // sola función (`paisDeParametro`) decide: presente pero no reconocido falla cerrado.
    expect(numeroDelShellPara("basura")).toBe("112");
    // /solicitar honra el país desde que el asistente lo refleja en la URL (ver numero-del-shell.test.ts).
    expect(numeroDelShellPara("ZZ")).toBe("112");
  });

  it("no promete rescate ni tiempos", () => {
    expect(html(createElement(BarraEmergencia))).not.toMatch(/en camino|llega|garantiz|a salvo/i);
  });
});

describe("mapa de navegación", () => {
  it("cada destino del menú y de los atajos es una página real (un enlace roto en una emergencia es daño)", () => {
    const hrefs = [...GRUPOS_MENU.flatMap((g) => g.enlaces), ...ENLACES_RAPIDOS].map((e) => e.href);
    const sinPagina = hrefs.filter((h) => {
      const dir = h.replace(/^\//, "");
      return !["src/app/(public)", "src/app/(auth)", "src/app"].some((base) => existsSync(join(RAIZ, base, dir, "page.tsx")));
    });
    expect(sinPagina).toEqual([]);
  });

  it("los cuatro públicos, la persona afectada primero, sin patrocinio dentro de sus enlaces de ayuda", () => {
    expect(GRUPOS_MENU.map((g) => g.id)).toEqual(["persona-afectada", "voluntaria", "organizacion", "apoyo"]);
    const ayuda = GRUPOS_MENU[0].enlaces.map((e) => e.href);
    expect(ayuda.some((h) => /apoyar|sponsor/i.test(h))).toBe(false);
  });

  it("ruta activa: '/' solo exacta; el resto incluye hijas pero no prefijos parciales", () => {
    expect(esRutaActiva("/", "/")).toBe(true);
    expect(esRutaActiva("/mapa", "/")).toBe(false);
    expect(esRutaActiva("/ayudar/registro", "/ayudar")).toBe(true);
    expect(esRutaActiva("/ayudarme", "/ayudar")).toBe(false);
  });

  it("la barra inferior es solo de persona afectada (no de la portada ni del panel)", () => {
    for (const r of ["/solicitar", "/mapa", "/seguimiento/abc", "/recursos"]) expect(esRutaPersonaAfectada(r)).toBe(true);
    for (const r of ["/sos", "/sos/atrapado", "/sos/atrapado/dictar", "/buscar-persona"]) expect(esRutaPersonaAfectada(r)).toBe(true);
    for (const r of ["/", "/ayudar", "/demo", "/ingresar", "/panel"]) expect(esRutaPersonaAfectada(r)).toBe(false);
  });
});

describe("pestañas inferiores", () => {
  it("sin caso guardado: Ayuda, Mapa, Llamar (Llamar siempre última)", () => {
    const p = pestanasInferiores("123", null);
    expect(p.map((x) => x.clave)).toEqual(["ayuda", "mapa", "llamar"]);
    expect(p.at(-1)?.href).toBe("tel:123");
  });

  it("con caso guardado aparece Mi caso y el token se codifica", () => {
    const p = pestanasInferiores("123", "a b/c");
    expect(p.map((x) => x.clave)).toEqual(["ayuda", "mapa", "mi-caso", "llamar"]);
    expect(p.find((x) => x.clave === "mi-caso")?.href).toBe("/seguimiento/a%20b%2Fc");
  });

  it("un valor vacío o desmesurado en localStorage no se convierte en enlace", () => {
    expect(rutaMiCaso("   ")).toBeNull();
    expect(rutaMiCaso("x".repeat(500))).toBeNull();
    expect(rutaMiCaso(null)).toBeNull();
  });

  it("la barra no se pinta fuera de las rutas de persona afectada (en el servidor no hay ruta: nada)", () => {
    expect(html(createElement(BarraInferior))).toBe("");
  });
});

describe("Cabecera v2", () => {
  it("conserva <header> y el enlace a Inicio con su nombre accesible", async () => {
    const out = await renderAsync(createElement(CabeceraV2));
    expect(out).toContain("<header");
    expect(out).toMatch(/<a [^>]*href="\/"/);
    expect(out).toContain('aria-label="Puente: ir al inicio"');
  });

  it("ofrece los cuatro grupos y el selector de Apariencia dentro del menú", async () => {
    const out = await renderAsync(createElement(CabeceraV2));
    for (const g of GRUPOS_MENU) expect(out).toContain(g.titulo);
    expect(out).toContain("Apariencia");
    expect(out).toContain("<details");
  });

  it("no lleva enlaces de patrocinio (la cabecera sale también en pantallas de ayuda)", async () => {
    // "/apoyar" está en el menú y se esconde según la ruta: eso lo prueba rutas-de-ayuda.test.ts.
    expect(await renderAsync(createElement(CabeceraV2))).not.toMatch(/sponsors/i);
  });
});

describe("Apariencia", () => {
  it("las cuatro opciones; claro por defecto y marcado como pulsado", async () => {
    const out = await renderAsync(createElement(Apariencia));
    for (const o of OPCIONES_APARIENCIA) expect(out).toContain(o.etiqueta);
    expect(out).toMatch(/aria-pressed="true"[^>]*value="claro"|value="claro"[^>]*aria-pressed="true"/);
  });

  it("refleja la cookie vigente; una cookie ajena cae en claro", async () => {
    cookieActual.valor = "oscuro";
    expect(await renderAsync(createElement(Apariencia))).toMatch(/aria-pressed="true"[^>]*value="oscuro"|value="oscuro"[^>]*aria-pressed="true"/);
    cookieActual.valor = "<script>";
    expect(await renderAsync(createElement(Apariencia))).toMatch(/aria-pressed="true"[^>]*value="claro"|value="claro"[^>]*aria-pressed="true"/);
  });

  it("solo valores conocidos entran a la cookie", async () => {
    expect(leerApariencia("alto")).toBe("alto");
    expect(leerApariencia("rosa")).toBeNull();
    expect(leerApariencia(null)).toBeNull();
    const fd = new FormData();
    fd.set("apariencia", "javascript:alert(1)");
    await fijarApariencia(fd);
    expect(guardada.llamadas).toEqual([]);
    fd.set("apariencia", "oscuro");
    await fijarApariencia(fd);
    expect(guardada.llamadas[0]?.[0]).toBe(COOKIE_APARIENCIA);
    expect(guardada.llamadas[0]?.[1]).toBe("oscuro");
  });

  it("el layout raíz lee la MISMA cookie y los mismos valores (si uno cambia, esto rompe)", () => {
    const raiz = leer("src/app/layout.tsx");
    expect(raiz).toContain(`COOKIE_APARIENCIA = "${COOKIE_APARIENCIA}"`);
    for (const o of OPCIONES_APARIENCIA.filter((x) => x.valor !== "claro")) expect(raiz).toContain(`"${o.valor}"`);
  });
});

describe("layout público: v1 intacto, v2 opcional", () => {
  const pagina = createElement("main", { id: "contenido" }, "cuerpo");
  const layout = PublicLayout as unknown as (p: { children: ReactNode }) => Promise<ReactNode>;

  it("v1 (default): mismas bandas de siempre y ningún elemento del shell v2", async () => {
    const out = await renderAsync((await layout({ children: pagina })) as never);
    expect(out).toContain('aria-label="Aviso de seguridad"');
    expect(out).toContain("bg-red-700");
    expect(out).not.toContain("Acciones rápidas");
    expect(out).not.toContain("Apariencia");
    expect(out).not.toContain("bg-emergencia");
  });

  it("v2: el 123 va ANTES que la cabecera y que el contenido", async () => {
    ui.v2 = true;
    const out = await renderAsync((await layout({ children: pagina })) as never);
    const orden = ['aria-label="Aviso de seguridad"', "<header", 'id="contenido"'].map((t) => out.indexOf(t));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
    expect(out).toContain('href="tel:123"');
    expect(out).toContain("<footer");
  });
});

describe("el 123 nunca se presenta como número de otro país", () => {
  it.each(["/", "/mapa", "/recursos", "/seguimiento/tok"])("en %s (no sabe el país) hay que aclarar que es de Colombia", (ruta) => {
    expect(numeroSoloValeEnColombia(ruta)).toBe(true);
  });

  it.each(["/sos", "/sos/cerca", "/solicitar"])("en %s el número ya sigue al país elegido", (ruta) => {
    expect(numeroSoloValeEnColombia(ruta)).toBe(false);
  });

  it("las dos barras de emergencia lo dicen y enlazan al selector de país", () => {
    for (const barra of [BarraEmergencia, SafetyBanner]) {
      const out = html(createElement(barra));
      expect(texto(out)).toMatch(/en Colombia\s*\.\s*¿Estás en otro país\?/);
      expect(out).toContain(`href="${RUTA_CAMBIAR_PAIS}"`);
    }
  });
});

describe("la barra en la portada-vitrina (sin repetir lo que la portada dice debajo)", () => {
  afterEach(() => {
    nav.ruta = null;
  });

  it("conserva el número, su país y la llamada; solo suelta el enlace repetido", () => {
    nav.ruta = "/";
    const out = html(createElement(BarraEmergencia, { portadaRotulaElNumero: true }));
    expect(texto(out)).toContain("Puente no reemplaza a la línea de emergencias. 123 en Colombia");
    expect(out).toContain('href="tel:123"');
    expect(out).not.toContain(`href="${RUTA_CAMBIAR_PAIS}"`);
  });

  it.each(["/mapa", "/recursos"])("en %s sigue ofreciendo cambiar de país", (actual) => {
    nav.ruta = actual;
    const out = html(createElement(BarraEmergencia, { portadaRotulaElNumero: true }));
    expect(out).toContain(`href="${RUTA_CAMBIAR_PAIS}"`);
  });
});
