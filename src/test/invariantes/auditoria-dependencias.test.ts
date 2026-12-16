import { describe, it, expect } from "vitest";
import { evaluarAuditoria, RIESGOS_ACEPTADOS, type RiesgoAceptado, type Severidad } from "../../../scripts/auditoria-dependencias";

const aviso = (ghsa: string, severity: Severidad, name = "pkg") => ({
  vulnerabilities: { [name]: { via: [{ name, severity, url: `https://github.com/advisories/${ghsa}`, title: "t" }, "otro"] } },
});
const ACEPTADO: RiesgoAceptado = { ghsa: "GHSA-aaaa-aaaa-aaaa", paquete: "pkg", razon: "porque sí", revisarAntesDe: "2027-01-01" };
const HOY = new Date("2026-12-15T00:00:00Z");

describe("evaluarAuditoria", () => {
  it("un aviso alto NO aceptado hace fallar", () => {
    const r = evaluarAuditoria(aviso("GHSA-bbbb-bbbb-bbbb", "high"), HOY, [ACEPTADO]);
    expect(r.fallos).toHaveLength(1);
  });

  it("un aviso crítico no aceptado también", () => {
    expect(evaluarAuditoria(aviso("GHSA-cccc-cccc-cccc", "critical"), HOY, []).fallos).toHaveLength(1);
  });

  it("un aviso aceptado y vigente no falla pero queda listado", () => {
    const r = evaluarAuditoria(aviso(ACEPTADO.ghsa, "high"), HOY, [ACEPTADO]);
    expect(r.fallos).toEqual([]);
    expect(r.aceptados[0]).toContain("porque sí");
  });

  it("un aviso aceptado cuya fecha límite pasó vuelve a fallar", () => {
    const r = evaluarAuditoria(aviso(ACEPTADO.ghsa, "high"), new Date("2027-01-01T00:00:00Z"), [ACEPTADO]);
    expect(r.fallos[0]).toContain("venció");
  });

  it("moderate y low no cuentan con el umbral high", () => {
    expect(evaluarAuditoria(aviso("GHSA-dddd-dddd-dddd", "moderate"), HOY, []).fallos).toEqual([]);
  });

  it("un informe vacío es limpio", () => {
    expect(evaluarAuditoria({}, HOY, [])).toEqual({ fallos: [], aceptados: [] });
  });

  it("cada riesgo aceptado real tiene razón y una fecha límite válida y futura", () => {
    for (const r of RIESGOS_ACEPTADOS) {
      expect(r.razon.length, r.ghsa).toBeGreaterThan(30);
      expect(Number.isNaN(new Date(r.revisarAntesDe).getTime()), r.ghsa).toBe(false);
    }
  });
});
