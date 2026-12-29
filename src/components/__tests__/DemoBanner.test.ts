import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi, describe, it, expect, beforeEach } from "vitest";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn() }));
const bd = vi.hoisted(() => ({ getIncidenteActivo: vi.fn() }));
vi.mock("@/lib/modo", () => modo);
vi.mock("@/core/incidentes/activo", () => bd);
const ui = vi.hoisted(() => ({ v2: false }));
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => ui.v2 }));

import { DemoBanner } from "@/components/DemoBanner";
import { NADIE_RESPONDE_CORTO, RESUMEN_PROYECTO, ROTULO_PROYECTO } from "@/content/aviso-proyecto";

const html = () => renderToStaticMarkup(createElement(DemoBanner));

beforeEach(() => {
  modo.esModoDemo.mockReset();
  bd.getIncidenteActivo.mockReset();
  ui.v2 = false;
});

describe("DemoBanner", () => {
  it("en demo muestra el aviso completo, el 123 y el enlace al estado del piloto", () => {
    modo.esModoDemo.mockReturnValue(true);
    const out = html();
    expect(out).toContain(ROTULO_PROYECTO);
    expect(out).toContain(NADIE_RESPONDE_CORTO);
    expect(out).toContain("llama primero al");
    expect(out).toContain("No escribas datos reales");
    // El número local va antes que cualquier explicación sobre el proyecto incompleto.
    expect(out.indexOf('href="tel:123"')).toBeLessThan(out.indexOf(NADIE_RESPONDE_CORTO));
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

  it("v1 queda como estaba: sin botón de 'Ver detalles' ni clases de celular", () => {
    modo.esModoDemo.mockReturnValue(true);
    const out = html();
    expect(out).not.toContain("<button");
    expect(out).not.toContain("max-[480px]");
    // La clase de la región, no la palabra suelta "static": cualquier texto que la contenga rompería esto.
    const clases = out.match(/<div role="region"[^>]*class="([^"]*)"/)?.[1].split(/\s+/) ?? [];
    expect(clases).toContain("sticky");
    expect(clases).not.toContain("static");
  });

  it("v2: en celular se pliega a una fila (insignia + 'Ver detalles') y conserva el aviso completo y sus enlaces", () => {
    modo.esModoDemo.mockReturnValue(true);
    ui.v2 = true;
    const out = html();
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain("Ver detalles");
    // El texto, el 123 y "Qué falta para el piloto" siguen en el documento (solo ocultos por CSS en celular).
    expect(out).toContain("No escribas datos reales");
    expect(out).toContain('href="tel:123"');
    expect(out).toContain('href="/confianza#estado-del-piloto"');
    expect(out).toMatch(/class="max-\[480px\]:hidden"/);
    // Sigue siendo sticky y es UN solo enlace tel: (los E2E del shell cuentan uno por superficie).
    expect(out).toMatch(/class="[^"]*\bsticky\b[^"]*\btop-0\b/);
    // ...salvo en celular, donde pasa a estática (un botón pegado al borde tapa contenido; ver el comentario del componente).
    expect(out).toContain("max-[480px]:static");
    expect(out.match(/href="tel:/g)).toHaveLength(1);
  });

  it("v2: la fila plegada (lo único visible en celular sin pulsar) ya dice que no hay datos reales ni atención", () => {
    modo.esModoDemo.mockReturnValue(true);
    ui.v2 = true;
    const out = html();
    const boton = out.match(/<button[\s\S]*?<\/button>/)?.[0] ?? "";
    expect(boton).toMatch(/sin datos reales/i);
    expect(boton).toContain(RESUMEN_PROYECTO);
    expect(RESUMEN_PROYECTO).toMatch(/no atiende emergencias reales/i);
  });
});
