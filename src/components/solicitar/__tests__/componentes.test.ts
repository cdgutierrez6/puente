import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { ComboboxMunicipio } from "../ComboboxMunicipio";
import { Confirmacion } from "../Confirmacion";
import { FormularioSolicitud } from "../FormularioSolicitud";

const formulario = (modoDemo: boolean) => renderToStaticMarkup(createElement(FormularioSolicitud, { modoDemo }));
const resultado = { casoId: "c1", prioridadNivel: "CRITICO", categorias: [], fuenteTriage: "REGLAS", seguimientoToken: "tok123" };

describe("FormularioSolicitud (render inicial)", () => {
  it("expone contador 0/2000, los cinco atajos y el combobox accesible", () => {
    const html = formulario(false);
    expect(html).toContain("0/2000");
    for (const e of ["Agua", "Comida", "Médico", "Refugio", "Rescate"]) expect(html).toContain(`>${e}</button>`);
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
  });

  it("fuera de demo pide nombre, teléfono y ubicación", () => {
    const html = formulario(false);
    expect(html).toContain('id="nombre"');
    expect(html).toContain('id="telefono"');
    expect(html).toContain("Usar mi ubicación");
    expect(html).not.toContain("no ingreses datos reales");
  });

  it("en demo oculta nombre, teléfono y ubicación y explica por qué", () => {
    const html = formulario(true);
    expect(html).not.toContain('id="nombre"');
    expect(html).not.toContain('id="telefono"');
    expect(html).not.toContain("Usar mi ubicación");
    expect(html).toContain("Usa solo datos ficticios.");
  });

  it("el envío es sticky en móvil con safe-area y hay región aria-live para 'Enviando…'", () => {
    const html = formulario(false);
    expect(html).toContain("sticky bottom-0");
    expect(html).toContain("safe-area-inset-bottom");
    expect(html).toContain('aria-live="polite"');
  });

  it("radios y checkbox miden 44 px de alto como mínimo (WCAG 2.5.5)", () => {
    const html = formulario(false);
    expect(html.match(/min-h-11/g)?.length).toBeGreaterThanOrEqual(8);
    expect(html).toContain('type="radio"');
  });
});

describe("ComboboxMunicipio", () => {
  const base = {
    id: "municipio",
    municipios: [],
    onReintentar: () => {},
    valor: "",
    onValor: () => {},
    onElegir: () => {},
    seleccionado: null,
    invalido: false,
  };
  it("en carga marca aria-busy y anuncia el estado", () => {
    const html = renderToStaticMarkup(createElement(ComboboxMunicipio, { ...base, estado: "cargando" }));
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Cargando municipios…");
  });
  it("en error ofrece Reintentar", () => {
    const html = renderToStaticMarkup(createElement(ComboboxMunicipio, { ...base, estado: "error" }));
    expect(html).toContain("No se pudo cargar la lista de municipios");
    expect(html).toContain(">Reintentar</button>");
  });
  it("inválido expone aria-invalid", () => {
    const html = renderToStaticMarkup(createElement(ComboboxMunicipio, { ...base, estado: "listo", invalido: true }));
    expect(html).toContain('aria-invalid="true"');
  });
});

describe("Confirmacion", () => {
  it("conserva status, h1 enfocable, alerta del 123 en CRÍTICO, enlace al seguimiento y Copiar enlace", () => {
    const html = renderToStaticMarkup(createElement(Confirmacion, { resultado, modoDemo: false }));
    expect(html).toContain('role="status"');
    expect(html).toContain('tabindex="-1"');
    expect(html).toContain('role="alert"');
    expect(html).toContain('href="tel:123"');
    expect(html).toContain('href="/seguimiento/tok123"');
    expect(html).toContain(">Copiar enlace</button>");
  });
  it("sin CRÍTICO no hay alerta; en demo se avisa que el caso es de ejemplo", () => {
    const html = renderToStaticMarkup(
      createElement(Confirmacion, { resultado: { ...resultado, prioridadNivel: "MEDIO" }, modoDemo: true }),
    );
    expect(html).not.toContain('role="alert"');
    expect(html).toContain("nadie va a responder");
    expect(html).toContain('href="/demo/panel"');
    expect(html).not.toContain("Un coordinador");
    expect(html).not.toContain("Recibimos tu solicitud");
    expect(html).not.toContain("Mientras esperas");
    // El número de emergencia va primero.
    expect(html.indexOf("tel:123")).toBeLessThan(html.indexOf("Solicitud ficticia registrada"));
  });
  it("sin token muestra el código del caso en vez de enlace", () => {
    const html = renderToStaticMarkup(
      createElement(Confirmacion, { resultado: { ...resultado, seguimientoToken: undefined }, modoDemo: false }),
    );
    expect(html).toContain("c1");
    expect(html).not.toContain("Copiar enlace");
  });
});
