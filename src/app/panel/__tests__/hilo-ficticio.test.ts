// El panel no puede ofrecer caja de texto en el caso de un visitante. Se pinta la página REAL.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const hilo = vi.hoisted(() => ({ cajaDePrueba: false }));

vi.mock("next/navigation", () => ({ redirect: vi.fn(), useRouter: () => ({ refresh: () => {} }) }));
vi.mock("@/lib/modo", () => ({ esModoDemo: () => true }));
vi.mock("@/lib/usuario-vigente", () => ({
  operadorVigente: async () => ({ id: "u", rol: "COORDINADOR", organizacionId: "o" }),
}));
vi.mock("@/lib/relay", () => ({
  servicioRelay: {
    listarMensajesOrg: async () => ({ ok: true, mensajes: [], soloRespuestasDePrueba: true, cajaDePrueba: hilo.cajaDePrueba }),
  },
}));

import { AVISO_CAJA_DE_PRUEBA, RESPUESTAS_ORG_FICTICIAS } from "@/core/demo/respuestas-ficticias";
import HiloRelayOrgPage from "../relay/[sesionId]/page";

const pintar = async () =>
  renderToStaticMarkup(createElement("div", null, await HiloRelayOrgPage({ params: Promise.resolve({ sesionId: "s1" }) })));

describe("hilo del panel de ejemplo", () => {
  it("caso de un visitante: solo frases fijas, sin caja de texto", async () => {
    hilo.cajaDePrueba = false;
    const html = await pintar();
    expect(html).not.toMatch(/<textarea|<input/);
    for (const { cuerpo } of RESPUESTAS_ORG_FICTICIAS) expect(html).toContain(cuerpo);
  });

  it("caso sembrado: frases fijas y una caja que avisa que no envía ni guarda", async () => {
    hilo.cajaDePrueba = true;
    const html = await pintar();
    for (const { cuerpo } of RESPUESTAS_ORG_FICTICIAS) expect(html).toContain(cuerpo);
    expect(html).toMatch(/<textarea/);
    expect(html).toContain(AVISO_CAJA_DE_PRUEBA);
  });
});
