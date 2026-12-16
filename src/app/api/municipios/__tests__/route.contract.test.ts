import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const bd = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ prisma: { municipio: { findMany: bd.findMany } } }));

import { GET } from "../route";

/** Complementa route.test.ts: forma exacta de cada fila y higiene del error. */

const FILA = { codDane: "66001", nombre: "Pereira", departamento: { nombre: "Risaralda" } };
let salida: string[];

beforeEach(() => {
  bd.findMany.mockReset();
  salida = [];
  for (const nivel of ["log", "info", "warn", "error"] as const) {
    vi.spyOn(console, nivel).mockImplementation((...a: unknown[]) => void salida.push(a.map(String).join(" ")));
  }
});
afterEach(() => vi.restoreAllMocks());

describe("GET /api/municipios: contrato", () => {
  it("cada fila expone exactamente codDane, nombre y depto (nada interno de la fila de BD)", async () => {
    bd.findMany.mockResolvedValue([{ ...FILA, id: "interno", poblacion: 1, departamento: { nombre: "Risaralda", id: "x" } }]);
    const { data } = await (await GET()).json();
    expect(Object.keys(data[0]).sort()).toEqual(["codDane", "depto", "nombre"]);
  });

  it("pide solo municipios y ordenados por departamento y nombre (orden estable para el combobox)", async () => {
    bd.findMany.mockResolvedValue([]);
    await GET();
    const arg = bd.findMany.mock.calls[0]![0];
    expect(arg.where).toEqual({ tipo: "MUNICIPIO" });
    expect(arg.orderBy).toEqual([{ departamento: { nombre: "asc" } }, { nombre: "asc" }]);
  });

  it("lista vacía es 200 con data [] (no es un error)", async () => {
    bd.findMany.mockResolvedValue([]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ data: [] });
  });

  it("503: mensaje genérico, sin el texto crudo del error, y el log registra el evento sin PII", async () => {
    bd.findMany.mockRejectedValue(new Error("password authentication failed for user 3001234567"));
    const res = await GET();
    expect(res.status).toBe(503);
    const cuerpo = await res.json();
    expect(cuerpo).toEqual({ error: expect.any(String) });
    expect(JSON.stringify(cuerpo)).not.toMatch(/password|3001234567/);
    expect(salida.some((l) => l.includes("municipios.error"))).toBe(true);
    expect(salida.join("\n")).not.toContain("3001234567");
  });
});
