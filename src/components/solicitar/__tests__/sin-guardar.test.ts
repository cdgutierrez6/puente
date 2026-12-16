import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Invariante 1 del juez: en PUENTE_MODO=demo con la interfaz v2, /solicitar no crea ni guarda nada,
 * tampoco por la puerta "Escribir en vez de elegir" (que abre este formulario). Son pruebas de
 * código fuente a propósito: no hay BD ni navegador en CI unitario, y lo que se vigila es que
 * nadie mueva el `fetch` o el borrador por delante de la guarda `sinGuardar`.
 */
const leer = (...partes: string[]) => readFileSync(path.join(process.cwd(), ...partes), "utf8");
const formulario = leer("src", "components", "solicitar", "FormularioSolicitud.tsx");

describe("FormularioSolicitud con sinGuardar", () => {
  it("la guarda de sinGuardar viene ANTES del POST a /api/solicitudes", () => {
    const guarda = formulario.indexOf("if (sinGuardar) {");
    const post = formulario.indexOf('fetch("/api/solicitudes"');
    expect(guarda).toBeGreaterThan(-1);
    expect(post).toBeGreaterThan(guarda);
  });

  it("el borrador del navegador (lectura y escritura) está condicionado a sinGuardar", () => {
    expect(formulario).toContain("sinGuardar ? null : cargarBorrador(");
    expect(formulario).toContain("if (sinGuardar || !listoParaGuardar || resultado) return;");
  });

  it("la v1 fuera de demo no cambia: el pedido es false por defecto y solo demo lo fuerza", () => {
    expect(formulario).toContain("sinGuardar: sinGuardarPedido = false");
    expect(formulario).toContain("const sinGuardar = sinGuardarPedido || modoDemo;");
  });

  // R3.0 (decisión de Cristian): antes este test afirmaba que la v1 en demo SÍ creaba un caso de
  // ejemplo (solo v2 lo cortaba). Ya no: en demo ninguna interfaz guarda, y el servidor rechaza igual.
  it("en demo el formulario no guarda aunque la página no pase sinGuardar (v1)", () => {
    expect(formulario).toMatch(/sinGuardarPedido \|\| modoDemo/);
  });

  it("la página solo lo activa con v2 en demo", () => {
    const pagina = leer("src", "app", "(public)", "solicitar", "page.tsx");
    expect(pagina).toContain("sinGuardar={uiV2 && modoDemo}");
  });
});
