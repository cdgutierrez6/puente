import { vi, describe, it, expect, beforeEach } from "vitest";
import type { PrismaClient } from "@prisma/client";

const purgarPiiVencida = vi.fn();
vi.mock("../../privacy/purga", () => ({ purgarPiiVencida: (...a: unknown[]) => purgarPiiVencida(...a) }));

import { ejecutarMantenimiento, TAMANO_LOTE } from "../mantenimiento";

/** BD falsa: todas las tablas vacías salvo lo que el test sobreescriba. */
function dbFalsa(extra: Record<string, unknown> = {}): PrismaClient {
  const vacia = {
    findMany: vi.fn().mockResolvedValue([]),
    count: vi.fn().mockResolvedValue(0),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
    updateMany: vi.fn().mockResolvedValue({ count: 0 }),
  };
  return {
    caso: { count: vi.fn().mockResolvedValue(0) },
    idempotencyKey: { ...vacia },
    relaySession: { ...vacia },
    rateLimit: { ...vacia },
    revelacionContacto: { ...vacia },
    ...extra,
  } as unknown as PrismaClient;
}

beforeEach(() => purgarPiiVencida.mockReset().mockResolvedValue(0));

describe("ejecutarMantenimiento", () => {
  it("sin nada pendiente devuelve ceros", async () => {
    const r = await ejecutarMantenimiento(dbFalsa());
    expect(r).toMatchObject({ purgados: 0, restantes: 0, presupuestoAgotado: false, fallos: [] });
  });

  it("acota cada lote a TAMANO_LOTE y repite mientras el lote venga lleno", async () => {
    purgarPiiVencida.mockResolvedValueOnce(TAMANO_LOTE).mockResolvedValueOnce(7);
    const r = await ejecutarMantenimiento(dbFalsa());
    expect(purgarPiiVencida).toHaveBeenCalledTimes(2);
    expect(purgarPiiVencida.mock.calls[0][2]).toEqual({ limite: TAMANO_LOTE });
    expect(r.porTarea.piiVencida.procesados).toBe(TAMANO_LOTE + 7);
    expect(r.purgados).toBe(TAMANO_LOTE + 7);
  });

  it("se detiene al agotar el presupuesto y reporta lo que queda", async () => {
    purgarPiiVencida.mockResolvedValue(TAMANO_LOTE); // siempre lleno: nunca terminaría solo
    const caso = { count: vi.fn().mockResolvedValue(120) };
    let t = 0;
    const reloj = () => (t += 400); // cada consulta del reloj avanza 400 ms
    const r = await ejecutarMantenimiento(dbFalsa({ caso }), { presupuestoMs: 1_000, reloj });
    expect(r.presupuestoAgotado).toBe(true);
    expect(purgarPiiVencida.mock.calls.length).toBeLessThan(5);
    expect(r.restantes).toBe(120);
  });

  it("un fallo en una tarea no frena a las demás y se informa sin mensaje de error", async () => {
    const err = Object.assign(new Error("valor secreto 3001234567"), { code: "P2002" });
    const rateLimit = {
      findMany: vi.fn().mockRejectedValue(err),
      count: vi.fn().mockResolvedValue(0),
      deleteMany: vi.fn(),
    };
    const idempotencyKey = {
      findMany: vi.fn().mockResolvedValue([{ key: "k1" }]),
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
      count: vi.fn().mockResolvedValue(0),
    };
    const r = await ejecutarMantenimiento(dbFalsa({ rateLimit, idempotencyKey }));
    expect(r.fallos).toEqual([{ tarea: "rateLimit", error: { name: "Error", code: "P2002" } }]);
    expect(JSON.stringify(r)).not.toContain("3001234567");
    expect(r.porTarea.idempotencia.procesados).toBe(1);
  });

  it("el borrado de rate_limit conserva las ventanas reiniciadas entre el SELECT y el DELETE", async () => {
    const ahora = new Date("2026-12-15T10:00:00Z");
    const rateLimit = {
      findMany: vi.fn().mockResolvedValue([{ clave: "a" }]),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      count: vi.fn().mockResolvedValue(0),
    };
    await ejecutarMantenimiento(dbFalsa({ rateLimit }), { ahora });
    expect(rateLimit.deleteMany).toHaveBeenCalledWith({ where: { clave: { in: ["a"] }, reinicioEn: { lt: ahora } } });
  });
});
