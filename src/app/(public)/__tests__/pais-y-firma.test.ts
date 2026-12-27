import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const estado = vi.hoisted(() => ({ pais: null as string | null, v2: true }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/recursos",
  useSearchParams: () => new URLSearchParams(estado.pais ? { pais: estado.pais } : {}),
}));
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => estado.v2 }));
vi.mock("@/lib/modo", () => ({ esModoDemo: () => true }));

import RecursosPage from "../recursos/page";
import GuiaPage from "../recursos/[amenaza]/page";
import BuscarPersonaPage from "../buscar-persona/page";
import AtrapadoPage from "../sos/atrapado/page";
import ParaEmpresasPage from "../para-empresas/page";
import { WizardSolicitud } from "@/components/solicitar-v2/WizardSolicitud";
import { TEXTO_SOLO_COLOMBIA_BUSCAR } from "@/content/buscar-persona";
import { AVISO_GUIA_SIN_FIRMA } from "@/content/informacion";
import { RUTA_CASO_EJEMPLO } from "@/core/demo/caso-ejemplo";

const html = (el: ReactElement) => renderToStaticMarkup(el);
const texto = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const consulta = () => Promise.resolve(estado.pais ? { pais: estado.pais } : {});
const recursos = () => html(createElement(RecursosPage));
const guiaSismo = async () => html(await GuiaPage({ params: Promise.resolve({ amenaza: "sismo" }), searchParams: Promise.resolve({}) }));
/** El bloque del aviso, tal como sale en la página. */
const avisoDeFirma = (h: string) => h.match(/<div data-aviso-sin-firma[^>]*>.*?<\/div>/)?.[0] ?? "";

beforeEach(() => {
  estado.pais = null;
  estado.v2 = true;
});

describe("guía de sismo sin firma: /recursos y /recursos/sismo dicen lo mismo", () => {
  it.each([true, false])("el mismo aviso en las dos páginas (PUENTE_UI v2=%s)", async (v2) => {
    estado.v2 = v2;
    const enRecursos = avisoDeFirma(recursos());
    expect(enRecursos).toContain(AVISO_GUIA_SIN_FIRMA);
    expect(avisoDeFirma(await guiaSismo())).toBe(enRecursos);
  });

  it("el aviso va antes de la guía y fuera de sus desplegables", () => {
    const h = recursos();
    const guia = h.slice(h.indexOf('id="guia-sismo"'));
    expect(guia.indexOf("data-aviso-sin-firma")).toBeLessThan(guia.indexOf("<details"));
  });

  it("fuera de Colombia el aviso ofrece el número local y no el 123", () => {
    estado.pais = "MX";
    const aviso = avisoDeFirma(recursos());
    expect(aviso).toContain('href="tel:911"');
    expect(aviso).not.toContain("tel:123");
  });
});

describe("fuera de Colombia (?pais=MX)", () => {
  beforeEach(() => {
    estado.pais = "MX";
  });

  it("/buscar-persona avisa que la lista es de Colombia (y en Colombia no)", async () => {
    expect(texto(html(await BuscarPersonaPage({ searchParams: consulta() })))).toContain(TEXTO_SOLO_COLOMBIA_BUSCAR);
    estado.pais = null;
    expect(texto(html(await BuscarPersonaPage({ searchParams: consulta() })))).not.toContain(TEXTO_SOLO_COLOMBIA_BUSCAR);
  });

  it("/sos/atrapado nombra el país elegido en vez de preguntar por Colombia", async () => {
    const t = texto(html(await AtrapadoPage({ searchParams: consulta() })));
    expect(t).toContain("Números para México. Cambiar de país");
    expect(t).not.toContain("¿No estás en Colombia?");
  });

  it("/para-empresas pone primero el número local y rotula el 123 como de Colombia", () => {
    const t = texto(html(createElement(ParaEmpresasPage)));
    expect(t).toMatch(/reemplaza al\s+911\s+o al\s+112\s+\(en Colombia, el 123\)/);
  });

  it("el asistente conserva el país en el enlace al caso de ejemplo", () => {
    const h = html(createElement(WizardSolicitud, { modoDemo: true, paisInicial: "MX" }));
    expect(h).toContain(`href="${RUTA_CASO_EJEMPLO}?pais=MX"`);
  });
});
