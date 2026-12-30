import { describe, expect, it, vi } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { enviarRespuestaRapida } from "../enviarRespuesta";
import { RESPUESTAS_RAPIDAS, TEXTO_RESPUESTAS_RAPIDAS, TEXTO_SEGUIMIENTO } from "../textos";

describe("respuestas rápidas", () => {
  it("son las tres del diseño, con id único", () => {
    expect(RESPUESTAS_RAPIDAS.map((r) => r.etiqueta)).toEqual(["Sigo igual", "Ya no necesito ayuda", "Cambió algo"]);
    expect(new Set(RESPUESTAS_RAPIDAS.map((r) => r.id)).size).toBe(RESPUESTAS_RAPIDAS.length);
  });

  it("ningún texto de la pantalla usa jerga ni promete rescate o tiempos", () => {
    const textos = [
      ...Object.values(TEXTO_SEGUIMIENTO),
      ...Object.values(TEXTO_RESPUESTAS_RAPIDAS),
      ...RESPUESTAS_RAPIDAS.flatMap((r) => [r.etiqueta, r.cuerpo]),
    ];
    for (const t of textos) expect(encontrarJerga(t), t).toEqual([]);
  });

  it("envía por el endpoint del relay, con el cuerpo y la sesión", async () => {
    const f = vi.fn().mockResolvedValue({ ok: true });
    const r = await enviarRespuestaRapida("/api/seguimiento/abc", "ses1", RESPUESTAS_RAPIDAS[0], f as unknown as typeof fetch);
    expect(r).toEqual({ ok: true });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe("/api/seguimiento/abc");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ cuerpo: RESPUESTAS_RAPIDAS[0].cuerpo, sesionId: "ses1" });
  });

  it("devuelve el motivo que manda el servidor para que la pantalla lo muestre", async () => {
    const f = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Demasiados mensajes. Espera un momento." }) });
    expect(await enviarRespuestaRapida("/x", "s", RESPUESTAS_RAPIDAS[0], f as unknown as typeof fetch)).toEqual({
      ok: false,
      error: "Demasiados mensajes. Espera un momento.",
    });
  });

  it("un rechazo del servidor o un fallo de red devuelven ok:false sin lanzar", async () => {
    const rechazo = vi.fn().mockResolvedValue({ ok: false, status: 403 });
    const caida = vi.fn().mockRejectedValue(new Error("red"));
    expect(await enviarRespuestaRapida("/x", "s", RESPUESTAS_RAPIDAS[1], rechazo as unknown as typeof fetch)).toEqual({ ok: false });
    expect(await enviarRespuestaRapida("/x", "s", RESPUESTAS_RAPIDAS[1], caida as unknown as typeof fetch)).toEqual({ ok: false });
  });
});
