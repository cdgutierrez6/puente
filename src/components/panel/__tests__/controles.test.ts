import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/panel/tablero" }));

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn() }));
vi.mock("@/lib/modo", () => modo);
vi.mock("../acciones-demo", () => ({ reiniciarDemoAccion: async () => ({ ok: true }) }));

import { BandaDemoPanel } from "../BandaDemoPanel";
import { EstadoVacio } from "../EstadoVacio";
import { FormularioFiltros } from "../FiltrosCasos";
import { Paginacion } from "../Paginacion";
import { PanelNav } from "../PanelNav";

const sinFiltros = { mios: false, pagina: 1 };

describe("PanelNav", () => {
  const out = renderToStaticMarkup(
    createElement(PanelNav, { enlaces: [{ href: "/panel", etiqueta: "Casos" }, { href: "/panel/tablero", etiqueta: "Tablero" }], salir: async () => {} }),
  );

  it("en móvil el menú arranca colapsado tras un botón con aria-expanded", () => {
    expect(out).toMatch(/aria-expanded="false"/);
    expect(out).toMatch(/aria-controls="[^"]+"/);
    expect(out).toMatch(/<ul[^>]*class="[^"]*\bhidden\b[^"]*lg:flex/);
  });

  it("marca la página actual y conserva 'Salir'", () => {
    expect(out).toContain('aria-current="page"');
    expect(out).toContain("Salir");
  });
});

describe("FormularioFiltros", () => {
  const out = renderToStaticMarkup(createElement(FormularioFiltros, { filtros: sinFiltros, municipios: [{ codigo: "05001", nombre: "Ejemplo" }] }));

  it("es un GET (URL compartible, sin JS) con los cuatro filtros", () => {
    expect(out).toContain('method="get"');
    for (const n of ["prioridad", "municipio", "estado", "mios"]) expect(out).toContain(`name="${n}"`);
  });

  it("cada campo tiene <label> asociado", () => {
    for (const id of ["f-prioridad", "f-municipio", "f-estado"]) expect(out).toContain(`for="${id}"`);
  });

  it("'Quitar filtros' solo aparece con un filtro activo", () => {
    expect(out).not.toContain("Quitar filtros");
    const con = renderToStaticMarkup(createElement(FormularioFiltros, { filtros: { ...sinFiltros, mios: true }, municipios: [] }));
    expect(con).toContain("Quitar filtros");
    expect(con).toContain("checked");
  });
});

describe("Paginacion", () => {
  it("no se pinta con una sola página", () => {
    expect(renderToStaticMarkup(createElement(Paginacion, { filtros: sinFiltros, total: 100 }))).toBe("");
  });

  it("conserva los filtros en los enlaces y muestra el rango", () => {
    const out = renderToStaticMarkup(createElement(Paginacion, { filtros: { ...sinFiltros, prioridad: "ALTO", pagina: 2 }, total: 250 }));
    expect(out).toContain("Casos 101–200 de 250");
    expect(out).toContain("prioridad=ALTO");
    expect(out).toContain('rel="prev"');
    expect(out).toContain("pagina=3");
  });
});

describe("BandaDemoPanel", () => {
  it("en demo avisa de los datos de ejemplo y ofrece reiniciar (con confirmación)", () => {
    modo.esModoDemo.mockReturnValue(true);
    const out = renderToStaticMarkup(createElement(BandaDemoPanel, { puedeReiniciar: true }));
    expect(out).toContain("Estás viendo datos de ejemplo");
    expect(out).toContain("Reiniciar datos ficticios");
    expect(out).toContain("<dialog");
  });

  it("quien no puede reiniciar solo ve el aviso", () => {
    modo.esModoDemo.mockReturnValue(true);
    const out = renderToStaticMarkup(createElement(BandaDemoPanel, { puedeReiniciar: false }));
    expect(out).toContain("datos de ejemplo");
    expect(out).not.toContain("Reiniciar datos ficticios");
  });

  it("fuera de demo no renderiza nada", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(renderToStaticMarkup(createElement(BandaDemoPanel, { puedeReiniciar: true }))).toBe("");
  });
});

describe("EstadoVacio", () => {
  it("un fallo de carga se anuncia como alerta; un vacío, como estado", () => {
    expect(renderToStaticMarkup(createElement(EstadoVacio, { titulo: "x", alerta: true }))).toContain('role="alert"');
    expect(renderToStaticMarkup(createElement(EstadoVacio, { titulo: "No hay casos abiertos" }))).toContain('role="status"');
  });
});
