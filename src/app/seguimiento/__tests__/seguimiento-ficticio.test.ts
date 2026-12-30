// Sin datos reales, quien abre su seguimiento no puede quedarse creyendo que alguien va a responder.
// Se pinta la página REAL (v1 y v2) con un hilo abierto: es justo cuando desaparecía el único aviso.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const modo = vi.hoisted(() => ({ demo: true, v2: false, prioridad: "ALTO", verificado: "VERIFICADO", cajaDePrueba: true }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  usePathname: () => "/seguimiento/t",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/modo", () => ({ esModoDemo: () => modo.demo }));
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => modo.v2 }));
vi.mock("@/lib/ratelimit", () => ({ consumirLimite: async () => ({ permitido: true }) }));
vi.mock("@/core/relay/seguimiento", () => ({
  casoPorSeguimiento: async () => ({ id: "c", prioridadNivel: modo.prioridad, estadoVerificacion: modo.verificado }),
}));
vi.mock("@/lib/relay", () => ({
  servicioRelay: {
    listarHilosVictima: async () => [
      {
        sesionId: "s1",
        estado: "ABIERTA",
        organizacion: "Cruz de ejemplo",
        soloRespuestasDePrueba: modo.demo,
        cajaDePrueba: modo.demo && modo.cajaDePrueba,
        mensajes: [{ id: "m1", emisor: "ORG", cuerpo: "Hola", creadoEn: new Date("2026-01-01T10:00:00Z") }],
      },
    ],
  },
}));

import { RESPUESTAS_VISITANTE_FICTICIAS } from "@/core/demo/respuestas-ficticias";
import SeguimientoPage from "../[token]/page";

const pintar = async () =>
  renderToStaticMarkup(createElement("div", null, await SeguimientoPage({ params: Promise.resolve({ token: "t" }) })));

/** Frases que dan a entender que hay alguien detrás. */
const PROMETE_RESPUESTA = [
  /cu[aá]ndo te van a responder/i,
  /cu[aá]ndo recibir[aá]s respuesta/i,
  /se revisa antes/i,
  /Tu solicitud lleg[oó] a Puente/i,
  /Una organizaci[oó]n tom[oó] tu caso/i,
  /Un coordinador revis[oó]/i,
  /verificado por un coordinador/i,
  /No enviamos notificaciones/i,
  /Se lo enviamos a la organizaci[oó]n/i,
  /tu tel[eé]fono no se comparte/i,
];

describe.each([
  ["v1", false],
  ["v2", true],
])("seguimiento %s de un caso ficticio con un hilo abierto", (_nombre, v2) => {
  it("avisa bajo el título y dentro de la conversación, con el número local primero", async () => {
    Object.assign(modo, { demo: true, v2 });
    const html = await pintar();
    expect(html).toContain("Caso ficticio: nadie va a ir ni a responder.");
    expect(html).toContain("Conversación de prueba: del otro lado está quien use el panel de ejemplo");
    expect(html).toContain("Los mensajes se guardan hasta el reinicio diario");
    expect(html.indexOf('href="tel:123"')).toBeGreaterThan(-1);
    // Arriba: tras el título y antes de la prioridad y de cualquier estado o mensaje.
    expect(html.indexOf('href="tel:123"')).toBeLessThan(html.indexOf("Caso ficticio"));
    expect(html.indexOf("Caso ficticio")).toBeLessThan(html.indexOf("Prioridad"));
    for (const frase of PROMETE_RESPUESTA) expect(html).not.toMatch(frase);
  });

  it("caso de un visitante: solo botones de respuesta fija, sin caja de texto", async () => {
    Object.assign(modo, { demo: true, v2, cajaDePrueba: false });
    const html = await pintar();
    modo.cajaDePrueba = true;
    expect(html).not.toContain("<textarea");
    for (const { etiqueta } of RESPUESTAS_VISITANTE_FICTICIAS) expect(html).toContain(etiqueta);
    expect(html).toContain("solo se envían respuestas fijas");
    expect(html).toContain("Los mensajes se guardan hasta el reinicio diario");
    expect(html).not.toContain("No escribas datos reales");
  });

  it("caso de ejemplo sembrado: botones y una caja que avisa que no envía ni guarda", async () => {
    Object.assign(modo, { demo: true, v2 });
    const html = await pintar();
    expect(html).toContain("<textarea");
    expect(html).toContain("no se envía ni se guarda, solo lo ves tú");
    for (const { etiqueta } of RESPUESTAS_VISITANTE_FICTICIAS) expect(html).toContain(etiqueta);
  });

  it("con datos reales no aparece nada de esto y el texto de siempre sigue", async () => {
    Object.assign(modo, { demo: false, v2 });
    const html = await pintar();
    expect(html).not.toMatch(/ficticio|de prueba/i);
    expect(html).toContain("Una organización tomó tu caso.");
    expect(html).toContain("No enviamos notificaciones");
  });
});
