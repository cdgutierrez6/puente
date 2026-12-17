import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn(() => true) }));
vi.mock("@/lib/modo", () => modo);
// La server action arrastra next-auth y la BD: aquí solo importa que exista.
vi.mock("@/app/(auth)/ingresar/demo-acciones", () => ({ entrarComoDemo: vi.fn() }));

import DemoPage from "../page";
import PanelDeEjemploPage from "../panel/page";
import { RUTA_PANEL_DE_EJEMPLO } from "@/core/demo/guion-90s";

const render = (c: () => unknown) => renderToStaticMarkup(createElement(c as () => never));

beforeEach(() => modo.esModoDemo.mockReturnValue(true));

describe("/demo/panel (panel de ejemplo)", () => {
  it("en demo ofrece 'Entrar al panel de ejemplo' y rotula los datos como de ejemplo", () => {
    const out = render(PanelDeEjemploPage);
    expect(out).toContain("Entrar al panel de ejemplo");
    expect(out).toContain("Datos de ejemplo");
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
  });

  it("el 123 está a un toque y no hay patrocinio ni donaciones", () => {
    const out = render(PanelDeEjemploPage);
    expect(out).toContain('href="tel:123"');
    expect(out).not.toMatch(/patrocin|donaci|sponsor/i);
  });

  it.each(["piloto", "produccion"])("responde 404 fuera de demo (%s): no renderiza el botón", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(() => render(PanelDeEjemploPage)).toThrow();
  });

  it("la ruta del guion apunta a esta página", () => {
    expect(RUTA_PANEL_DE_EJEMPLO).toBe("/demo/panel");
  });
});

describe("/demo con el guion de 90 s", () => {
  it("lo muestra, enlaza al panel de ejemplo y conserva el recorrido de 60 s existente", () => {
    const out = render(DemoPage);
    expect(out).toContain("Si solo tienes 90 segundos");
    expect(out).toContain(`href="${RUTA_PANEL_DE_EJEMPLO}"`);
    expect(out).toContain("Paso 1 de 5");
  });

  it("no promete rescate ni tiempos", () => {
    expect(render(DemoPage)).not.toMatch(/en camino|pronto llegar|te rescatamos/i);
  });
});
