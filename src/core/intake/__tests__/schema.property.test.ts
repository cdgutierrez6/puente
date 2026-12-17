import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { solicitudSchema } from "../schema";

/**
 * El borde de la API recibe input adversario: el esquema nunca debe lanzar (debe devolver un
 * resultado), y la normalización (trim/defaults) debe ser estable al reaplicarse.
 */
const NUM_RUNS = 100;

const contacto = fc.record(
  {
    nombre: fc.string({ maxLength: 60 }),
    telefono: fc.string({ maxLength: 30 }),
    direccionExacta: fc.string({ maxLength: 80 }),
  },
  { requiredKeys: [] },
);

/** Solicitudes cercanas a lo válido (mezcla de válidas e inválidas) para ejercer los refine. */
const solicitudCandidata = fc.record(
  {
    texto: fc.string({ maxLength: 120 }),
    codMpio: fc.oneof(fc.stringMatching(/^\d{5}$/), fc.string({ maxLength: 8 })),
    viaIntake: fc.constantFrom("AUTO_REPORTE", "TERCERO", "OTRA"),
    canal: fc.constantFrom("WEB", "WHATSAPP", "SMS", "FAX"),
    ubicacionTexto: fc.string({ maxLength: 80 }),
    contacto,
    latExacta: fc.double({ min: -100, max: 100 }),
    lngExacta: fc.double({ min: -200, max: 200 }),
    consentimiento: fc.boolean(),
  },
  { requiredKeys: ["texto", "codMpio", "viaIntake"] },
);

describe("solicitudSchema — propiedades", () => {
  it("nunca lanza, ante cualquier valor (incluidos no-objetos)", () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        expect(() => solicitudSchema.safeParse(x)).not.toThrow();
      }),
      { numRuns: NUM_RUNS },
    );
    fc.assert(
      fc.property(solicitudCandidata, (x) => {
        expect(() => solicitudSchema.safeParse(x)).not.toThrow();
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("normalizar es idempotente: normalizar(normalizar(x)) == normalizar(x)", () => {
    fc.assert(
      fc.property(solicitudCandidata, (x) => {
        const una = solicitudSchema.safeParse(x);
        fc.pre(una.success);
        if (!una.success) return;
        const dos = solicitudSchema.safeParse(una.data);
        expect(dos.success).toBe(true);
        if (dos.success) expect(dos.data).toEqual(una.data);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("lo aceptado cumple los invariantes: texto recortado y no vacío, lat/lng juntas, auto-reporte con consentimiento", () => {
    fc.assert(
      fc.property(solicitudCandidata, (x) => {
        const r = solicitudSchema.safeParse(x);
        fc.pre(r.success);
        if (!r.success) return;
        const d = r.data;
        expect(d.texto).toBe(d.texto.trim());
        expect(d.texto.length).toBeGreaterThanOrEqual(3);
        expect(d.codMpio).toMatch(/^\d{5}$/);
        expect(d.latExacta == null).toBe(d.lngExacta == null);
        if (d.viaIntake === "AUTO_REPORTE") expect(d.consentimiento).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it("rechaza siempre un auto-reporte sin consentimiento y lat sin lng", () => {
    fc.assert(
      fc.property(fc.stringMatching(/^[a-z]{3,20}$/), fc.stringMatching(/^\d{5}$/), (texto, codMpio) => {
        const sinConsent = solicitudSchema.safeParse({ texto, codMpio, viaIntake: "AUTO_REPORTE", consentimiento: false });
        expect(sinConsent.success).toBe(false);
        const soloLat = solicitudSchema.safeParse({ texto, codMpio, viaIntake: "TERCERO", latExacta: 4.6 });
        expect(soloLat.success).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
