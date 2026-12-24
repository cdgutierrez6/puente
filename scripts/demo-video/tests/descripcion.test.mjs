import { describe, expect, it } from "vitest";
import { AVISO_VOZ } from "../lib/config.mjs";
import { avisoOcultos, textoDescripcion } from "../lib/descripcion.mjs";

describe("textoDescripcion", () => {
  it("siempre declara la voz sintética", () => {
    const t = textoDescripcion("Pedir ayuda");
    expect(t.startsWith("Pedir ayuda\n")).toBe(true);
    expect(t).toContain(AVISO_VOZ);
    expect(t).toContain("voz sintética");
  });

  it("un capítulo que no oculta nada NO afirma que se ocultó algo", () => {
    expect(textoDescripcion("X")).not.toContain("se ocultaron");
    expect(textoDescripcion("X", [])).not.toContain("se ocultaron");
  });

  it("lista exactamente lo que el capítulo declara", () => {
    const t = textoDescripcion("X", ["correos de ejemplo", "números secundarios"]);
    expect(t).toContain("se ocultaron algunos elementos de la pantalla (correos de ejemplo; números secundarios)");
    expect(t).not.toContain("botones de apoyo");
  });

  it("avisoOcultos vacío no deja línea en blanco", () => {
    expect(avisoOcultos([])).toBe("");
  });
});
