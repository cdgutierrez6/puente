import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  LimitadorMemoria,
  consumirLimite,
  respuestaLimite,
  segundosHastaReinicio,
  _fijarLimitador,
  _resetLimites,
  type LimitadorTasa,
} from "../ratelimit";
import { contratoLimitador } from "./ratelimit.contrato";

contratoLimitador("memoria", async () => {
  let reloj = 1_000_000;
  return {
    limitador: new LimitadorMemoria(() => reloj),
    avanzar: async (ms) => {
      reloj += ms;
    },
  };
});

describe("LimitadorMemoria", () => {
  it("barre las ventanas vencidas sin perder las vigentes", async () => {
    let reloj = 0;
    const l = new LimitadorMemoria(() => reloj);
    await l.consumir("vieja", 1, 10);
    reloj = 1_000;
    await l.consumir("vigente", 1, 100_000);
    // Fuerza el barrido periódico (cada 200 llamadas).
    for (let i = 0; i < 200; i++) await l.consumir(`relleno-${i}`, 1, 100_000);
    expect((await l.consumir("vigente", 1, 100_000)).permitido).toBe(false);
    // "vieja" venció y fue purgada: vuelve a empezar.
    expect((await l.consumir("vieja", 1, 10)).permitido).toBe(true);
  });
});

describe("consumirLimite: política de fallo", () => {
  const roto: LimitadorTasa = {
    consumir: () => Promise.reject(new Error("conexión caída con valores 3001234567")),
  };
  let consola: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    _fijarLimitador(null);
    consola.mockRestore();
  });

  it("cerrar: deniega y marca indisponible", async () => {
    _fijarLimitador(roto);
    const r = await consumirLimite({ clave: "k", maximo: 5, ventanaMs: 1000, alFallar: "cerrar", ambito: "t" });
    expect(r).toMatchObject({ permitido: false, restantes: 0, indisponible: true });
  });

  it("abrir: deja pasar y marca indisponible", async () => {
    _fijarLimitador(roto);
    const r = await consumirLimite({ clave: "k", maximo: 5, ventanaMs: 1000, alFallar: "abrir", ambito: "t" });
    expect(r).toMatchObject({ permitido: true, restantes: 5, indisponible: true });
  });

  it("registra el fallo SIN la clave (lleva IP/email) ni el mensaje del error", async () => {
    _fijarLimitador(roto);
    await consumirLimite({ clave: "login:email:victima@x.co", maximo: 5, ventanaMs: 1000, alFallar: "cerrar", ambito: "login-email" });
    expect(consola).toHaveBeenCalledTimes(1);
    const linea = String(consola.mock.calls[0]![0]);
    expect(linea).toContain("ratelimit.fallo");
    expect(linea).toContain("login-email");
    expect(linea).not.toContain("victima@x.co");
    expect(linea).not.toContain("3001234567");
  });

  it("sin fallo devuelve el conteo real, sin indisponible", async () => {
    _resetLimites();
    const r = await consumirLimite({ clave: "ok", maximo: 2, ventanaMs: 1000, alFallar: "cerrar", ambito: "t" });
    expect(r.permitido).toBe(true);
    expect(r.indisponible).toBeUndefined();
  });
});

describe("respuestaLimite", () => {
  const ahora = 10_000;

  it("429 con Retry-After en segundos redondeados hacia arriba", async () => {
    const res = respuestaLimite({ permitido: false, restantes: 0, reinicioEn: ahora + 1500 }, "Muchas.");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(await res.json()).toEqual({ error: "Muchas." });
  });

  it("503 con Retry-After si el limitador no estaba disponible", async () => {
    const res = respuestaLimite(
      { permitido: false, restantes: 0, reinicioEn: Date.now() + 10_000, indisponible: true },
      "Muchas.",
    );
    expect(res.status).toBe(503);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });

  it("Retry-After nunca baja de 1 aunque la ventana ya venciera", () => {
    expect(segundosHastaReinicio({ permitido: false, restantes: 0, reinicioEn: ahora - 5000 }, ahora)).toBe(1);
  });
});
