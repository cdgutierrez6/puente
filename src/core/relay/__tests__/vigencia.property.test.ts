import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { evaluarVigencia, type ContextoVigencia } from "../vigencia";

/**
 * La vigencia del hilo es una conjunción que falla CERRADO. Se fija una base 100 % vigente y se
 * muta UNA condición a la vez para comprobar que cada una, por sí sola, mata la vigencia.
 */
const NUM_RUNS = 100;
const T0 = new Date("2026-06-01T12:00:00Z").getTime();
const fecha = (ms: number): Date => new Date(ms);
const instante = fc.integer({ min: -1_000_000, max: 1_000_000 }).map((d) => fecha(T0 + d * 1000));
const vigenteBase = (over: Partial<ContextoVigencia> = {}): ContextoVigencia => ({
  reclamoEstado: "ACTIVO",
  orgNivel: "BASICA",
  esPrivilegiado: false,
  piiPurgadoEn: null,
  base: "INTERES_VITAL",
  consent: null,
  sessionExpiraEn: null,
  ...over,
});

describe("evaluarVigencia — propiedades", () => {
  it("el borde es estricto: en el instante exacto de expiración el hilo ya NO está vigente", () => {
    fc.assert(
      fc.property(instante, (ahora) => {
        const r = evaluarVigencia(vigenteBase({ sessionExpiraEn: ahora }), ahora);
        expect(r).toEqual({ vigente: false, motivo: "SESION_EXPIRADA" });
        const justoAntes = evaluarVigencia(vigenteBase({ sessionExpiraEn: fecha(ahora.getTime() + 1) }), ahora);
        expect(justoAntes.vigente).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("con todo lo demás en regla: ahora < expira <=> vigente (sin tope = vigente)", () => {
    fc.assert(
      fc.property(instante, instante, (ahora, expira) => {
        const r = evaluarVigencia(vigenteBase({ sessionExpiraEn: expira }), ahora);
        expect(r.vigente).toBe(ahora.getTime() < expira.getTime());
        if (!r.vigente) expect(r.motivo).toBe("SESION_EXPIRADA");
      }),
      { numRuns: NUM_RUNS },
    );
    fc.assert(
      fc.property(instante, (ahora) => {
        expect(evaluarVigencia(vigenteBase(), ahora).vigente).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("cada condición rota, sola, mata la vigencia con su motivo", () => {
    fc.assert(
      fc.property(instante, fc.constantFrom("LIBERADO", "COMPLETADO", "CANCELADO"), (ahora, estado) => {
        const inactivo = evaluarVigencia(vigenteBase({ reclamoEstado: estado as never }), ahora);
        expect(inactivo).toEqual({ vigente: false, motivo: "RECLAMO_INACTIVO" });

        const sinOrg = evaluarVigencia(vigenteBase({ orgNivel: "NO_VERIFICADA" }), ahora);
        expect(sinOrg).toEqual({ vigente: false, motivo: "ORG_NO_APROBADA" });
        const huerfano = evaluarVigencia(vigenteBase({ orgNivel: null }), ahora);
        expect(huerfano).toEqual({ vigente: false, motivo: "ORG_NO_APROBADA" });

        const purgada = evaluarVigencia(vigenteBase({ piiPurgadoEn: ahora }), ahora);
        expect(purgada).toEqual({ vigente: false, motivo: "PII_PURGADA" });

        const sinConsent = evaluarVigencia(vigenteBase({ base: "CONSENTIMIENTO", consent: null }), ahora);
        expect(sinConsent).toEqual({ vigente: false, motivo: "CONSENTIMIENTO_RETIRADO" });
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("un privilegiado opera sin org, pero eso no salta ninguna otra condición", () => {
    fc.assert(
      fc.property(instante, (ahora) => {
        expect(evaluarVigencia(vigenteBase({ esPrivilegiado: true, orgNivel: null }), ahora).vigente).toBe(true);
        expect(evaluarVigencia(vigenteBase({ esPrivilegiado: true, orgNivel: null, piiPurgadoEn: ahora }), ahora).vigente).toBe(false);
        expect(evaluarVigencia(vigenteBase({ esPrivilegiado: true, orgNivel: null, reclamoEstado: "LIBERADO" }), ahora).vigente).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  // Con rangos amplios la igualdad casi nunca sale: la expiración del consentimiento se genera a
  // ±2 ms de `ahora` para ejercer el borde `expiraEn <= ahora`.
  it("con CONSENTIMIENTO, solo vive mientras el consentimiento esté otorgado, no revocado y no vencido", () => {
    fc.assert(
      fc.property(instante, fc.integer({ min: -2, max: 2 }), fc.boolean(), (ahora, offsetMs, revocado) => {
        const expiraConsent = fecha(ahora.getTime() + offsetMs);
        const consent = {
          otorgadoEn: fecha(T0 - 10_000_000),
          revocadoEn: revocado ? fecha(T0) : null,
          expiraEn: expiraConsent,
        };
        const r = evaluarVigencia(vigenteBase({ base: "CONSENTIMIENTO", consent }), ahora);
        expect(r.vigente).toBe(!revocado && ahora.getTime() < expiraConsent.getTime());
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("es una función pura del contexto (determinista)", () => {
    fc.assert(
      fc.property(instante, instante, (ahora, expira) => {
        const ctx = vigenteBase({ sessionExpiraEn: expira });
        expect(evaluarVigencia(ctx, ahora)).toEqual(evaluarVigencia(ctx, ahora));
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
