import { describe, it, expect } from "vitest";
import { interpretarRespuestaRevelar, MENSAJES_REVELAR } from "../revelar";

describe("interpretarRespuestaRevelar", () => {
  it("devuelve tal cual un éxito DIRECTO", () => {
    const data = { ok: true, tipo: "DIRECTO", telefono: "3000000001", direccionExacta: null };
    expect(interpretarRespuestaRevelar(200, { data })).toEqual(data);
  });

  it("devuelve tal cual un éxito MEDIADO", () => {
    const data = { ok: true, tipo: "MEDIADO", relaySessionId: "s1", urlHiloPanel: "/panel/relay/s1" };
    expect(interpretarRespuestaRevelar(200, { data })).toEqual(data);
  });

  it.each(Object.keys(MENSAJES_REVELAR))("el motivo %s tiene un mensaje propio", (motivo) => {
    const r = interpretarRespuestaRevelar(403, { data: { ok: false, motivo } });
    expect(r).toEqual({ ok: false, mensaje: MENSAJES_REVELAR[motivo] });
  });

  it("cubre CASO_NO_VERIFICADO (motivo añadido por el core de privacidad)", () => {
    expect(MENSAJES_REVELAR.CASO_NO_VERIFICADO).toMatch(/verificar/i);
  });

  it("un motivo desconocido no revienta: mensaje neutro", () => {
    const r = interpretarRespuestaRevelar(403, { data: { ok: false, motivo: "NUEVO_MOTIVO" } });
    expect(r).toMatchObject({ ok: false, mensaje: expect.stringContaining("no está disponible") });
  });

  it("401 sin data indica sesión vencida (no 'sin reclamo')", () => {
    const r = interpretarRespuestaRevelar(401, { error: "No autorizado" });
    expect(r).toMatchObject({ ok: false, mensaje: expect.stringContaining("sesión") });
  });

  it.each([429, 503])("el límite de transporte (%i) se explica como espera", (status) => {
    const r = interpretarRespuestaRevelar(status, { error: "Demasiadas" });
    expect(r).toMatchObject({ ok: false, mensaje: expect.stringContaining("Espera") });
  });

  it.each([[500, null], [200, "texto"], [200, {}], [200, { data: { ok: true, tipo: "OTRO" } }]])(
    "respuesta inesperada (%i, %j) cae al mensaje genérico",
    (status, cuerpo) => {
      expect(interpretarRespuestaRevelar(status, cuerpo)).toMatchObject({ ok: false });
    },
  );
});
