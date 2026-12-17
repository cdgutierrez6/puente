import { describe, it, expect } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { registrarSolicitud, IntakeError } from "../servicio";
import type { EntradaSolicitud } from "../schema";

/**
 * Segunda capa de la guardia de PII en demo, probada sobre el SERVICIO (no la ruta). Desde R3.0 la
 * ruta responde 403 antes de llegar aquí, pero el servicio sigue siendo invocable (jobs, otras rutas)
 * y no debe aceptar PII ni tocar la base. No necesita BD: la guardia corre antes de cualquier consulta.
 */
const base: EntradaSolicitud = {
  texto: "necesitamos agua",
  codMpio: "66001",
  viaIntake: "TERCERO",
  canal: "WEB",
  consentimiento: false,
};

/** Proxy que falla ante CUALQUIER acceso: prueba que no se tocó la base. */
const dbProhibida = new Proxy({}, {
  get: (_t, prop) => {
    throw new Error(`La guardia de demo tocó la base (${String(prop)})`);
  },
}) as unknown as PrismaClient;

const CON_PII: ReadonlyArray<[string, Partial<EntradaSolicitud>, string]> = [
  ["teléfono estructurado", { contacto: { telefono: "3001234567" } }, "contacto.telefono"],
  ["nombre estructurado", { contacto: { nombre: "Ana" } }, "contacto.nombre"],
  ["coordenadas exactas", { latExacta: 4.8, lngExacta: -75.7 }, "latExacta"],
  ["teléfono en el texto", { texto: "llámame al 300 123 4567" }, "texto"],
  ["correo en el texto", { texto: "escribe a ana@correo.co" }, "texto"],
  ["dirección en la ubicación", { ubicacionTexto: "calle 12 con 5" }, "ubicacionTexto"],
];

describe("registrarSolicitud en demo: guardia de PII", () => {
  it.each(CON_PII)("rechaza %s con DATOS_PERSONALES_EN_DEMO y sin tocar la base", async (_n, cambio, campo) => {
    const err = await registrarSolicitud({ ...base, ...cambio }, { modo: "demo", prisma: dbProhibida }).catch((e) => e);
    expect(err).toBeInstanceOf(IntakeError);
    expect((err as IntakeError).codigo).toBe("DATOS_PERSONALES_EN_DEMO");
    expect((err as IntakeError).campos.map((c) => c.campo)).toContain(campo);
    // El detalle nunca devuelve el valor recibido.
    expect(JSON.stringify((err as IntakeError).campos)).not.toMatch(/3001234567|ana@correo|calle 12/);
  });

  it("el mensaje del error no fija el 123", async () => {
    const err = (await registrarSolicitud({ ...base, contacto: { telefono: "3001234567" } }, { modo: "demo", prisma: dbProhibida }).catch((e) => e)) as IntakeError;
    expect(err.message).not.toMatch(/\b123\b/);
  });

  it("la guardia no se activa fuera de demo (llega a la base: el proxy lanza un Error que no es IntakeError)", async () => {
    const err = await registrarSolicitud({ ...base, contacto: { telefono: "3001234567" } }, { modo: "piloto", prisma: dbProhibida }).catch((e) => e);
    expect(err).not.toBeInstanceOf(IntakeError);
  });
});
