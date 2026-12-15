import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi, describe, it, expect, beforeEach } from "vitest";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn() }));
const bd = vi.hoisted(() => ({ getIncidenteActivo: vi.fn() }));
vi.mock("@/lib/modo", () => modo);
vi.mock("@/core/incidentes/activo", () => bd);

import { DemoBanner } from "@/components/DemoBanner";

const html = () => renderToStaticMarkup(createElement(DemoBanner));

beforeEach(() => {
  modo.esModoDemo.mockReset();
  bd.getIncidenteActivo.mockReset();
});

describe("DemoBanner", () => {
  it("en demo muestra el aviso completo, el 123 y el enlace al estado del piloto", () => {
    modo.esModoDemo.mockReturnValue(true);
    const out = html();
    expect(out).toContain("Versión de demostración con datos de ejemplo");
    expect(out).toContain("No ingreses datos reales");
    expect(out).toContain('href="tel:123"');
    expect(out).toContain('href="/confianza#estado-del-piloto"');
  });

  it("es sticky: sigue a la vista cuando se baja por la página", () => {
    modo.esModoDemo.mockReturnValue(true);
    expect(html()).toMatch(/class="[^"]*\bsticky\b[^"]*\btop-0\b/);
  });

  it("en piloto/producción no renderiza nada", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(html()).toBe("");
  });

  it("NO consulta la base de datos (por eso no puede fallar abierto como el banner de BD)", () => {
    modo.esModoDemo.mockReturnValue(true);
    html();
    expect(bd.getIncidenteActivo).not.toHaveBeenCalled();
  });
});
