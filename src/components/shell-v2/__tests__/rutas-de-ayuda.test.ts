import { createElement, type ReactNode } from "react";
import { renderToReadableStream } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ruta = vi.hoisted(() => ({ actual: null as string | null }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined }) }));
vi.mock("next/navigation", () => ({ usePathname: () => ruta.actual, useSearchParams: () => new URLSearchParams() }));

import { CabeceraV2 } from "../CabeceraV2";
import { GRUPOS_MENU } from "../navegacion";
import { ENLACES_A_ESCONDER_EN_AYUDA, esEnlaceAEsconderEnAyuda, esRutaDeAyuda } from "../rutas-de-ayuda";

async function render(el: ReactNode): Promise<string> {
  const flujo = await renderToReadableStream(el as never);
  await flujo.allReady;
  return new Response(flujo).text();
}

beforeEach(() => {
  ruta.actual = null;
});

describe("rutas de ayuda", () => {
  it.each(["/sos", "/sos/atrapado", "/sos/atrapado/dictar", "/solicitar", "/solicitar/exito", "/seguimiento/abc"])("%s es ruta de ayuda", (r) => {
    expect(esRutaDeAyuda(r)).toBe(true);
  });

  it.each(["/", "/mapa", "/para-empresas", "/sosiego", "/solicitarx", "/transparencia"])("%s no es ruta de ayuda", (r) => {
    expect(esRutaDeAyuda(r)).toBe(false);
  });

  it("sin ruta conocida no se oculta nada", () => {
    expect(esRutaDeAyuda(null)).toBe(false);
  });

  it("los enlaces de patrocinio del menú están en la lista (si alguien añade uno, que lo clasifique)", () => {
    const delMenu = GRUPOS_MENU.flatMap((g) => g.enlaces).map((e) => e.href);
    for (const h of ["/apoyar", "/para-empresas", "/hoja-de-ruta", "/transparencia"]) {
      expect(delMenu).toContain(h);
      expect(esEnlaceAEsconderEnAyuda(h), h).toBe(true);
    }
    expect(ENLACES_A_ESCONDER_EN_AYUDA).not.toContain("/demo");
    expect(ENLACES_A_ESCONDER_EN_AYUDA).not.toContain("/confianza");
  });
});

describe("Cabecera v2 en rutas de ayuda", () => {
  it.each(["/sos", "/sos/atrapado/dictar", "/solicitar", "/seguimiento/tok"])("en %s no muestra patrocinio y conserva el resto", async (r) => {
    ruta.actual = r;
    const out = await render(createElement(CabeceraV2));
    for (const h of ENLACES_A_ESCONDER_EN_AYUDA) expect(out, h).not.toContain(`href="${h}"`);
    expect(out).not.toMatch(/Para empresas|Hoja de ruta|Transparencia|apoyar/);
    expect(out).toContain("Probar Puente");
    expect(out).toContain('href="/demo"');
    expect(out).toContain('href="/confianza"');
    expect(out).toContain('href="/sos"');
  });

  it.each(["/", "/mapa", "/demo"])("en %s sigue mostrando todo el menú", async (r) => {
    ruta.actual = r;
    const out = await render(createElement(CabeceraV2));
    for (const h of ["/para-empresas", "/hoja-de-ruta", "/transparencia"]) expect(out).toContain(`href="${h}"`);
    expect(out).toContain("Probar o apoyar Puente");
  });
});
