import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SosCercaPage from "../page";
import { TEXTO_NO_REEMPLAZA } from "@/components/sos/textos";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";

async function paginaHtml(pais?: string): Promise<string> {
  const el = await SosCercaPage({ searchParams: Promise.resolve(pais !== undefined ? { pais } : {}) });
  return renderToStaticMarkup(createElement("div", null, el));
}
const texto = (h: string) => h.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const primerFocoDe = (h: string) => h.slice(h.indexOf("<main")).match(/<(a|button|input|select|textarea|summary)\b[^>]*>/);

describe("/sos/cerca", () => {
  it("lo primero que se puede enfocar es la llamada al número local", async () => {
    const primero = primerFocoDe(await paginaHtml());
    expect(primero?.[1]).toBe("a");
    expect(primero?.[0]).toContain('href="tel:123"');
  });

  it("sin número confiable (otro país) la llamada a 112 sigue siendo lo primero", async () => {
    const h = await paginaHtml("FR");
    expect(primerFocoDe(h)?.[0]).toContain('href="tel:112"');
    expect(h).not.toContain('href="tel:123"');
  });

  it("dice que no reemplaza la línea de emergencias y que aquí no se registra nada, en cualquier país", async () => {
    for (const pais of [undefined, "MX"]) {
      const t = texto(await paginaHtml(pais));
      expect(t).toContain(TEXTO_NO_REEMPLAZA);
      expect(t).toContain(TEXTO_NO_REGISTRADA);
      expect(t).toContain("Esta página es un apoyo");
    }
  });

  it("no promete rescate ni tiempos y no menciona patrocinio", async () => {
    const t = texto(await paginaHtml());
    expect(t).not.toMatch(/en camino|rescatar|recibimos tu aviso|patrocin|donaci/i);
  });

  it("ofrece las dos entradas: en el lugar y lejos del lugar", async () => {
    const t = texto(await paginaHtml());
    expect(t).toContain("Sí, estoy en el lugar");
    expect(t).toContain("No, estoy lejos");
  });
});
