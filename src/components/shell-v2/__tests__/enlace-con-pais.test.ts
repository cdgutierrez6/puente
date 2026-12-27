import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import EnlaceConPais from "../EnlaceConPais";
import { shellDiceElLugar } from "../numero-del-shell";

const url = { pathname: "/", pais: null as string | null };
vi.mock("next/navigation", () => ({
  usePathname: () => url.pathname,
  useSearchParams: () => new URLSearchParams(url.pais ? { pais: url.pais } : {}),
}));

const hrefDe = (href: string) =>
  renderToStaticMarkup(createElement(EnlaceConPais, { href }, "x")).match(/href="([^"]*)"/)?.[1];

afterEach(() => {
  url.pathname = "/";
  url.pais = null;
});

describe("EnlaceConPais", () => {
  it("fuera de Colombia el href ya lleva el país, también con ancla", () => {
    url.pais = "MX";
    expect(hrefDe("/")).toBe("/?pais=MX");
    expect(hrefDe("/recursos#guia-sismo")).toBe("/recursos?pais=MX#guia-sismo");
    expect(hrefDe("https://example.org/")).toBe("https://example.org/");
  });

  it("en Colombia no cambia nada", () => {
    expect(hrefDe("/recursos")).toBe("/recursos");
  });

  // Las superficies que el país debe acompañar: volver a `next/link` en una de ellas lo pierde en silencio.
  it.each([
    "components/CabeceraPublica.tsx",
    "components/shell-v2/CabeceraV2.tsx",
    "components/Footer.tsx",
    "components/DemoBanner.tsx",
    "components/ui/Boton.tsx",
    "components/guias/SelectorAmenaza.tsx",
    "components/vitrina/PortadaVitrina.tsx",
    "app/(public)/recursos/[amenaza]/page.tsx",
    "app/(public)/page.tsx",
  ])("%s usa EnlaceConPais", (archivo) => {
    const fuente = readFileSync(join(process.cwd(), "src", archivo), "utf8");
    expect(fuente).not.toContain('from "next/link"');
    expect(fuente).toContain('from "@/components/shell-v2/EnlaceConPais"');
  });
});

describe("shellDiceElLugar", () => {
  it("/solicitar nombra el país solo fuera de Colombia", () => {
    expect(shellDiceElLugar("/solicitar", "MX")).toBe(true);
    expect(shellDiceElLugar("/solicitar", null)).toBe(false);
    expect(shellDiceElLugar("/solicitar", "CO")).toBe(false);
  });

  it("/sos lo dice la propia página; el resto de rutas siempre lo nombran", () => {
    expect(shellDiceElLugar("/sos", "MX")).toBe(false);
    expect(shellDiceElLugar("/mapa", null)).toBe(true);
  });
});
