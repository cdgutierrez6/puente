import { describe, it, expect } from "vitest";
import { SeedDemoBloqueadoError, exigirEntornoSeedDemo, problemasDeTextoLibreDemo } from "../guardias";

const CLAVE_VALIDA = "una-clave-de-prueba-larga";
const base = { DEMO_COORD_PASSWORD: CLAVE_VALIDA };

describe("exigirEntornoSeedDemo", () => {
  it("devuelve la contraseña en un entorno de desarrollo válido", () => {
    expect(exigirEntornoSeedDemo({ ...base, NODE_ENV: "development" })).toBe(CLAVE_VALIDA);
  });

  it("aborta si falta DEMO_COORD_PASSWORD (no hay valor por defecto)", () => {
    expect(() => exigirEntornoSeedDemo({})).toThrow(SeedDemoBloqueadoError);
    expect(() => exigirEntornoSeedDemo({ DEMO_COORD_PASSWORD: "" })).toThrow(/DEMO_COORD_PASSWORD/);
  });

  it("aborta si la contraseña es corta", () => {
    expect(() => exigirEntornoSeedDemo({ DEMO_COORD_PASSWORD: "corta" })).toThrow(/al menos 12/);
  });

  it("en producción exige SEED_DEMO=1 exacto", () => {
    const prod = { ...base, NODE_ENV: "production" };
    expect(() => exigirEntornoSeedDemo(prod)).toThrow(/SEED_DEMO=1/);
    expect(() => exigirEntornoSeedDemo({ ...prod, SEED_DEMO: "true" })).toThrow(/SEED_DEMO=1/);
    expect(exigirEntornoSeedDemo({ ...prod, SEED_DEMO: "1" })).toBe(CLAVE_VALIDA);
  });

  it.each(["piloto", "produccion"])("se niega con PUENTE_MODO=%s aunque SEED_DEMO=1", (modo) => {
    expect(() => exigirEntornoSeedDemo({ ...base, NODE_ENV: "production", SEED_DEMO: "1", PUENTE_MODO: modo })).toThrow(/PUENTE_MODO/);
  });

  it("PUENTE_MODO=demo o ausente no bloquea", () => {
    expect(exigirEntornoSeedDemo({ ...base, PUENTE_MODO: "demo" })).toBe(CLAVE_VALIDA);
  });

  it("el mensaje de error nunca contiene la contraseña", () => {
    const secreto = "secreto-que-no-debe-salir";
    try {
      exigirEntornoSeedDemo({ DEMO_COORD_PASSWORD: secreto, NODE_ENV: "production" });
      expect.unreachable();
    } catch (e) {
      expect((e as Error).message).not.toContain(secreto);
    }
    try {
      exigirEntornoSeedDemo({ DEMO_COORD_PASSWORD: "corta-12" });
    } catch (e) {
      expect((e as Error).message).not.toContain("corta-12");
    }
  });
});

describe("problemasDeTextoLibreDemo (guarda de mensajes/texto libre en demo)", () => {
  it.each([
    ["teléfono", "llámame al 300 123 4567"],
    ["cédula", "cc 1.234.567.890"],
    ["correo", "ana@correo.com"],
    ["dirección", "vivo en la carrera 7 # 12"],
  ])("detecta %s y nombra el campo sin devolver el valor", (_n, texto) => {
    const p = problemasDeTextoLibreDemo("cuerpo", texto);
    expect(p).toHaveLength(1);
    expect(p[0].campo).toBe("cuerpo");
    expect(JSON.stringify(p)).not.toContain(texto);
  });

  it("deja pasar texto útil sin datos personales", () => {
    expect(problemasDeTextoLibreDemo("cuerpo", "Somos 5, 3 niños; la calle está inundada")).toEqual([]);
    expect(problemasDeTextoLibreDemo("cuerpo", undefined)).toEqual([]);
  });
});
