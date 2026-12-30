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
    expect(t).toContain("la app real los muestra: correos de ejemplo; números secundarios.");
    expect(t).not.toContain("botones de apoyo");
  });

  it("una entrada con paréntesis no queda entre doble paréntesis", () => {
    const t = textoDescripcion("X", ["las esperas de carga (se recortan)"]);
    expect(t).not.toContain("((");
    expect(t).not.toContain("))");
  });

  it("siempre dice que aún no atiende emergencias reales", () => {
    expect(textoDescripcion("X")).toContain("aún no atiende emergencias reales");
  });

  it("lista lo que el video muestra y está por publicar, según los títulos de las escenas", () => {
    const t = textoDescripcion("X", [], AVISO_VOZ, [{ titulo: "Por publicar: voz" }, { titulo: "El mapa" }, {}]);
    expect(t).toContain("está por publicar (todavía no está en el sitio público): voz.");
    expect(textoDescripcion("X", [], AVISO_VOZ, [{ titulo: "El mapa" }])).not.toContain("por publicar");
  });

  it("avisoOcultos vacío no deja línea en blanco", () => {
    expect(avisoOcultos([])).toBe("");
  });
});
