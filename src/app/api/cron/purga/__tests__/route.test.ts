import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

const SECRETO = "s".repeat(40);

const ejecutar = vi.fn();
const getServerEnv = vi.fn();
vi.mock("@/core/mantenimiento", async (orig) => ({
  ...(await orig<typeof import("@/core/mantenimiento")>()),
  ejecutarMantenimiento: (...a: unknown[]) => ejecutar(...a),
}));
vi.mock("@/lib/env", () => ({ getServerEnv: () => getServerEnv() }));
vi.mock("@/lib/db", () => ({ prisma: {} }));

import { GET, maxDuration, runtime } from "../route";
import { PRESUPUESTO_MS } from "@/core/mantenimiento";

const peticion = (authorization?: string) =>
  new Request("http://localhost/api/cron/purga", {
    headers: { "x-vercel-id": "gru1::cron", ...(authorization ? { authorization } : {}) },
  });

const RESULTADO_OK = {
  purgados: 3,
  restantes: 0,
  porTarea: {},
  presupuestoAgotado: false,
  fallos: [],
};

let lineasLog: string[];

beforeEach(() => {
  ejecutar.mockReset().mockResolvedValue(RESULTADO_OK);
  getServerEnv.mockReset().mockReturnValue({ CRON_SECRET: SECRETO });
  lineasLog = [];
  const capturar = (l?: unknown) => void lineasLog.push(String(l));
  vi.spyOn(console, "log").mockImplementation(capturar);
  vi.spyOn(console, "warn").mockImplementation(capturar);
  vi.spyOn(console, "error").mockImplementation(capturar);
});
afterEach(() => vi.restoreAllMocks());

describe("GET /api/cron/purga: autenticación", () => {
  it("401 sin header y no ejecuta nada", async () => {
    const res = await GET(peticion());
    expect(res.status).toBe(401);
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it.each([
    ["secreto erróneo", `Bearer ${"x".repeat(40)}`],
    ["sin prefijo Bearer", SECRETO],
    ["secreto más corto", "Bearer corto"],
    ["secreto como prefijo", `Bearer ${SECRETO}extra`],
  ])("401 con %s y no ejecuta nada", async (_n, header) => {
    const res = await GET(peticion(header));
    expect(res.status).toBe(401);
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it("500 sin CRON_SECRET configurado y NO ejecuta (falla cerrado), aun con un header cualquiera", async () => {
    getServerEnv.mockReturnValue({ CRON_SECRET: undefined });
    for (const h of [undefined, "Bearer undefined", "Bearer "]) {
      const res = await GET(peticion(h));
      expect(res.status).toBe(500);
    }
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it("500 sin ejecutar si el entorno es inválido", async () => {
    getServerEnv.mockImplementation(() => {
      throw new Error("Configuración inválida");
    });
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it("no filtra el secreto en las respuestas de error ni en el log", async () => {
    const res = await GET(peticion(`Bearer ${"x".repeat(40)}`));
    expect(await res.text()).not.toContain(SECRETO);
    expect(lineasLog.join("\n")).not.toContain(SECRETO);
  });
});

describe("GET /api/cron/purga: ejecución", () => {
  it("200 con el resumen, no-store y presupuesto de tiempo", async () => {
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ purgados: 3, restantes: 0, presupuestoAgotado: false, fallos: 0 });
    expect(ejecutar).toHaveBeenCalledWith(expect.anything(), { presupuestoMs: PRESUPUESTO_MS });
  });

  it("registra el resultado estructurado con requestId y sin PII", async () => {
    await GET(peticion(`Bearer ${SECRETO}`));
    const linea = JSON.parse(lineasLog.find((l) => l.includes("cron.purga.resultado"))!);
    expect(linea).toMatchObject({ evento: "cron.purga.resultado", purgados: 3, restantes: 0, requestId: "gru1::cron" });
  });

  it("500 si alguna tarea falló (para que el cron quede en rojo), con el conteo de fallos", async () => {
    ejecutar.mockResolvedValue({ ...RESULTADO_OK, fallos: [{ tarea: "rateLimit", error: { name: "Error" } }] });
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect((await res.json()).fallos).toBe(1);
  });

  it("500 genérico sin filtrar el mensaje si el mantenimiento revienta", async () => {
    ejecutar.mockRejectedValue(new Error("fallo con postgres://u:clave@host/db"));
    const res = await GET(peticion(`Bearer ${SECRETO}`));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain("clave");
    expect(lineasLog.join("\n")).not.toContain("clave");
  });

  it("dos corridas seguidas no fallan", async () => {
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(200);
    expect((await GET(peticion(`Bearer ${SECRETO}`))).status).toBe(200);
  });
});

describe("configuración de runtime", () => {
  it("usa Node y el presupuesto de tiempo cabe en maxDuration con margen", () => {
    expect(runtime).toBe("nodejs");
    expect(PRESUPUESTO_MS).toBeLessThan(maxDuration * 1000);
  });
});
