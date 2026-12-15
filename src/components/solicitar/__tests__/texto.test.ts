import { describe, it, expect } from "vitest";
import { ATAJOS, MAX_TEXTO } from "../constantes";
import { agregarAtajo, enlaceSeguimiento } from "../texto";

const agua = ATAJOS[0];

describe("agregarAtajo", () => {
  it("sobre texto vacío pone la frase sola", () => {
    expect(agregarAtajo("", agua)).toBe("Necesitamos agua.");
  });
  it("añade tras el texto con un espacio y sin dobles espacios", () => {
    expect(agregarAtajo("Somos 3.  ", agua)).toBe("Somos 3. Necesitamos agua.");
  });
  it("es idempotente", () => {
    const una = agregarAtajo("Somos 3.", agua);
    expect(agregarAtajo(una, agua)).toBe(una);
  });
  it("no corta frases: si no cabe, deja el texto igual", () => {
    const lleno = "a".repeat(MAX_TEXTO - 5);
    expect(agregarAtajo(lleno, agua)).toBe(lleno);
  });
  it("hay exactamente los cinco atajos pedidos", () => {
    expect(ATAJOS.map((a) => a.etiqueta)).toEqual(["Agua", "Comida", "Médico", "Refugio", "Rescate"]);
  });
});

describe("enlaceSeguimiento", () => {
  it("construye un enlace absoluto y escapa el token", () => {
    expect(enlaceSeguimiento("https://puente.app/", "abc_-123")).toBe("https://puente.app/seguimiento/abc_-123");
    expect(enlaceSeguimiento("https://puente.app", "a/b")).toBe("https://puente.app/seguimiento/a%2Fb");
  });
});
