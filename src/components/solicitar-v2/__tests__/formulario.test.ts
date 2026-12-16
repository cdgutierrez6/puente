import { describe, expect, it } from "vitest";
import { HREF_FORMULARIO_ESCRITO, elegirFormulario } from "../formulario";

describe("elegirFormulario", () => {
  it("v1 siempre es el formulario escrito, con o sin parámetro (nada existente cambia)", () => {
    expect(elegirFormulario(false, undefined)).toBe("escrito");
    expect(elegirFormulario(false, "escribir")).toBe("escrito");
  });
  it("v2 muestra el asistente por defecto", () => {
    expect(elegirFormulario(true, undefined)).toBe("asistente");
    expect(elegirFormulario(true, "otra-cosa")).toBe("asistente");
  });
  it("criterio 2: 'Escribir en vez de elegir' abre el formulario v1", () => {
    const param = new URL(HREF_FORMULARIO_ESCRITO, "http://x").searchParams.get("modo") ?? undefined;
    expect(elegirFormulario(true, param)).toBe("escrito");
    expect(elegirFormulario(true, ["escribir", "x"])).toBe("escrito");
  });
});
