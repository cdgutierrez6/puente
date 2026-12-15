import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const findMany = vi.fn();
// Se envuelve el mock (no se expone directo): Vitest 2 marca la prueba como fallida con el error del
// mock cuando un vi.fn rechazado se entrega por referencia a la fábrica de vi.mock.
vi.mock("@/lib/db", () => ({ prisma: { municipio: { findMany: (...a: unknown[]) => findMany(...a) } } }));

import { GET } from "../route";

beforeEach(() => findMany.mockReset());
afterEach(() => vi.restoreAllMocks());

describe("GET /api/municipios", () => {
  it("devuelve la lista aplanada con Cache-Control inmutable y público", async () => {
    findMany.mockResolvedValue([{ codDane: "66001", nombre: "Pereira", departamento: { nombre: "Risaralda" } }]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [{ codDane: "66001", nombre: "Pereira", depto: "Risaralda" }] });
    const cc = res.headers.get("cache-control") ?? "";
    expect(cc).toContain("public");
    expect(cc).toContain("immutable");
    expect(cc).toContain("s-maxage");
  });

  it("si la base falla responde 503 SIN cachear (un error cacheado rompería la lista para todos)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    findMany.mockRejectedValue(new Error("db caída"));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(await res.json())).not.toMatch(/db caída/);
  });
});
