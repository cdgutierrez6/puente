import { vi, describe, it, expect, beforeEach, afterEach } from "vitest";

const queryRaw = vi.fn();
vi.mock("@/lib/db", () => ({ prisma: { $queryRaw: (...a: unknown[]) => queryRaw(...a) } }));
vi.mock("@/lib/modo", () => ({ modoActual: () => "demo" }));

import { GET } from "../route";

const req = () => new Request("http://localhost/api/salud", { headers: { "x-vercel-id": "gru1::t" } });

beforeEach(() => {
  queryRaw.mockReset();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/salud", () => {
  it("200 con db ok, modo y versión; no-store", async () => {
    queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    vi.stubEnv("VERCEL_GIT_COMMIT_SHA", "abc123");
    const res = await GET(req());
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toEqual({ db: "ok", modo: "demo", version: "abc123" });
  });

  it("503 sin detalle cuando la BD falla, y sin filtrar el mensaje de error", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    queryRaw.mockRejectedValue(new Error("connect ECONNREFUSED postgres://user:clave@host/db"));
    const res = await GET(req());
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const texto = await res.text();
    expect(JSON.parse(texto)).toEqual({ db: "error" });
    expect(texto).not.toContain("ECONNREFUSED");
    // Tampoco al log: el mensaje puede traer la cadena de conexión.
    expect(spy.mock.calls.join(" ")).not.toContain("clave");
    expect(spy.mock.calls.join(" ")).toContain("gru1::t");
  });

  it("503 si la BD no responde a tiempo", async () => {
    vi.useFakeTimers();
    vi.spyOn(console, "error").mockImplementation(() => {});
    queryRaw.mockReturnValue(new Promise(() => {}));
    const pendiente = GET(req());
    await vi.advanceTimersByTimeAsync(3_100);
    expect((await pendiente).status).toBe(503);
    vi.useRealTimers();
  });
});
