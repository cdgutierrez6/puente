import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SosPage from "../../page";
import AtrapadoPage from "../page";
import UbicacionPage from "../ubicacion/page";
import DictarPage from "../dictar/page";
import { TODOS_LOS_TEXTOS_ATRAPADO } from "@/components/sos-atrapado/textos";
import { encontrarJerga } from "@/content/glosario";

type Pagina = (p: { searchParams: Promise<{ pais?: string }> }) => Promise<React.ReactElement>;
async function html(pagina: Pagina, pais?: string): Promise<string> {
  const el = await pagina({ searchParams: Promise.resolve(pais ? { pais } : {}) });
  return renderToStaticMarkup(createElement("div", null, el));
}
const texto = (h: string) => h.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const primero = (h: string) => h.slice(h.indexOf("<main")).match(/<(a|button|input|select|textarea|summary)\b[^>]*>/)?.[0] ?? "";

const PAGINAS: ReadonlyArray<[string, Pagina]> = [
  ["/sos/atrapado", AtrapadoPage],
  ["/sos/atrapado/ubicacion", UbicacionPage],
  ["/sos/atrapado/dictar", DictarPage],
];

describe.each(PAGINAS)("%s", (_ruta, pagina) => {
  it("lo primero que se puede enfocar es el enlace tel: al número local (DNH-A1)", async () => {
    expect(primero(await html(pagina))).toContain('href="tel:123"');
  });

  it("sin número confiable ofrece 112 y 911, y la llamada sigue primero", async () => {
    const h = await html(pagina, "FR");
    expect(primero(h)).toContain('href="tel:112"');
    expect(h).toContain('href="tel:911"');
  });

  it("el botón de llamar mide al menos 80 px; el rojo es solo de enlaces tel:", async () => {
    const h = await html(pagina);
    expect(h).toContain("min-h-[80px]!");
    for (const e of h.match(/<(a|button)\b[^>]*color-emergencia[^>]*>/g) ?? []) expect(e).toContain("tel:");
  });

  it("no promete, no dice 'enviado' ni 'recibimos', sin jerga, sin patrocinio", async () => {
    const t = texto(await html(pagina));
    expect(encontrarJerga(t)).toEqual([]);
    expect(t).not.toMatch(/enviado|recibimos|recibido|panico|pánico|avisar a puente/i);
    expect(await html(pagina)).not.toMatch(/apoyar|sponsor|donar|donaci|patrocin|para-empresas/i);
  });

  it("dice que Puente no es el servicio de emergencias y no puede asegurar que alguien llegue", async () => {
    expect(texto(await html(pagina))).toContain("no puede asegurar que alguien llegue");
  });
});

describe("/sos/atrapado (A1)", () => {
  it("trae 'Haz esto ahora' con la tarjeta mínima rotulada como provisional", async () => {
    const t = texto(await html(AtrapadoPage));
    expect(t).toContain("Haz esto ahora");
    expect(t).toContain("Texto provisional tomado de la UNGRD; aún sin firma de un experto.");
    expect(t).toContain("Mantén la calma y respira despacio.");
  });

  it("dice que Puente no atiende desde aquí y que la página no funciona sin señal si no estaba abierta", async () => {
    const t = texto(await html(AtrapadoPage));
    expect(t).toContain("todavía no recibe avisos de peligro");
    expect(t).toContain("todavía no se guarda en tu teléfono para abrirla sin señal");
  });

  it("fuera de Colombia no muestra la guía colombiana y dice que no se registró nada", async () => {
    const t = texto(await html(AtrapadoPage, "MX"));
    expect(t).not.toContain("Mantén la calma y respira despacio.");
    expect(t).toContain("Para este lugar no tenemos una guía revisada");
    expect(t).toContain("no registró ninguna solicitud");
  });

  it("no enlaza a A3 mientras no exista (T10.11)", async () => {
    expect(await html(AtrapadoPage)).not.toContain("/sos/atrapado/senal");
  });
});

describe("/sos con las entradas nuevas", () => {
  it("la llamada sigue siendo lo primero y las entradas llegan después", async () => {
    const h = await html(SosPage);
    expect(primero(h)).toContain('href="tel:123"');
    expect(h.indexOf('href="/sos/atrapado"')).toBeGreaterThan(h.indexOf('href="tel:123"'));
    expect(h).toContain('href="/sos/cerca"');
  });

  it("conserva el país del evento en los enlaces", async () => {
    expect(await html(SosPage, "MX")).toContain('href="/sos/atrapado?pais=MX"');
  });
});

it("los textos del barrido pasan la lista de promesas (misma lista que promesas.test.ts)", () => {
  expect(TODOS_LOS_TEXTOS_ATRAPADO.flatMap((t) => encontrarJerga(t))).toEqual([]);
});
