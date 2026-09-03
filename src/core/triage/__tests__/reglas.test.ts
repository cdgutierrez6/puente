import { describe, it, expect } from "vitest";
import { motorReglas } from "../reglas";

const canal = "WEB" as const;

describe("motorReglas — fallback determinista", () => {
  it("detecta rescate crítico-vida y bandera de atrapados", async () => {
    const r = await motorReglas.clasificar({
      texto: "Estamos atrapados bajo los escombros, la casa se derrumbó",
      canal,
    });
    expect(r.categoriaPrimaria).toBe("RESCATE_BUSQUEDA");
    expect(r.urgencia).toBe("CRITICO_VIDA");
    expect(r.flags.atrapados).toBe(true);
    expect(r.fuente).toBe("REGLAS");
  });

  it("strip de acentos: 'niño herido que sangra' → MEDICO + flags niños/heridos", async () => {
    const r = await motorReglas.clasificar({
      texto: "Hay un niño herido que sangra mucho",
      canal,
    });
    expect(r.categoriaPrimaria).toBe("MEDICO");
    expect(r.flags.ninos).toBe(true);
    expect(r.flags.heridos).toBe(true);
  });

  it("extrae nº de personas", async () => {
    const r = await motorReglas.clasificar({
      texto: "No hay agua potable, somos 5 personas",
      canal,
    });
    expect(r.categoriaPrimaria).toBe("AGUA_POTABLE");
    expect(r.numeroPersonas).toBe(5);
  });

  it("texto sin señal → OTROS, INFORMATIVO, confianza BAJA", async () => {
    const r = await motorReglas.clasificar({ texto: "asdfgh qwerty", canal });
    expect(r.categoriaPrimaria).toBe("OTROS");
    expect(r.urgencia).toBe("INFORMATIVO");
    expect(r.confianza).toBe("BAJA");
  });

  it("nunca lanza, ni con texto vacío", async () => {
    await expect(motorReglas.clasificar({ texto: "", canal })).resolves.toBeTruthy();
  });

  it("una embarazada sin agua marca la bandera y categoría correctas", async () => {
    const r = await motorReglas.clasificar({
      texto: "Mi esposa está embarazada y no tenemos agua",
      canal,
    });
    expect(r.flags.embarazadas).toBe(true);
    expect([r.categoriaPrimaria, ...r.categoriasSecundarias]).toContain("AGUA_POTABLE");
  });
});
