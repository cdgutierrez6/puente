import { describe, it, expect } from "vitest";
import {
  derivarBaseLicitud,
  calcularTiemposVida,
  resumenPublicoSeguro,
  tienePii,
  FRESCURA_HORAS,
  PII_TTL_DIAS,
} from "../derivar";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../../domain/enums";

describe("derivar — base de licitud (Ley 1581)", () => {
  it("AUTO_REPORTE → CONSENTIMIENTO", () => {
    expect(derivarBaseLicitud("AUTO_REPORTE")).toBe("CONSENTIMIENTO");
  });
  it("TERCERO → INTERES_VITAL", () => {
    expect(derivarBaseLicitud("TERCERO")).toBe("INTERES_VITAL");
  });
});

describe("derivar — tiempos de vida", () => {
  it("calcula frescura y purga de PII a partir de ahora", () => {
    const ahora = new Date("2026-09-03T00:00:00Z");
    const { caducaEn, caducaPiiAt } = calcularTiemposVida(ahora);
    expect(caducaEn.getTime()).toBe(ahora.getTime() + FRESCURA_HORAS * 3_600_000);
    expect(caducaPiiAt.getTime()).toBe(ahora.getTime() + PII_TTL_DIAS * 86_400_000);
    expect(caducaPiiAt.getTime()).toBeGreaterThan(caducaEn.getTime());
  });
});

describe("resumenPublicoSeguro — NUNCA filtra PII", () => {
  it("se construye solo de campos estructurados, sin texto libre", () => {
    const resumen = resumenPublicoSeguro({
      categoriaPrimaria: "AGUA_POTABLE",
      urgencia: "URGENTE",
      flags: { ...FLAGS_VULNERABILIDAD_VACIAS, ninos: true },
      numeroPersonas: 3,
    });
    expect(resumen).toContain("agua potable");
    expect(resumen).toContain("urgencia urgente");
    expect(resumen).toContain("ninos");
    expect(resumen).toContain("3 personas");
    // No debe haber forma de que un nombre/teléfono entre aquí: solo campos tipados.
    expect(resumen).not.toMatch(/\d{7,}/); // ningún teléfono
  });
});

describe("tienePii", () => {
  it("detecta PII por contacto, ubicación exacta o texto libre", () => {
    expect(tienePii({ texto: "algo" })).toBe(true);
    expect(tienePii({ contacto: { telefono: "3001234567" } })).toBe(true);
    expect(tienePii({ latExacta: 4.8 })).toBe(true);
    expect(tienePii({})).toBe(false);
  });
});

describe("derivar — tiempos de vida en demo", () => {
  it("frescura y vencimiento caen a las 24 h (no 72 h / 180 días)", async () => {
    const { calcularTiemposVidaDemo, CASO_DEMO_TTL_HORAS } = await import("../derivar");
    const ahora = new Date("2026-09-03T00:00:00Z");
    const t = calcularTiemposVidaDemo(ahora);
    expect(CASO_DEMO_TTL_HORAS).toBe(24);
    expect(t.caducaEn.getTime()).toBe(ahora.getTime() + 24 * 3_600_000);
    expect(t.caducaPiiAt.getTime()).toBe(t.caducaEn.getTime());
  });
});
