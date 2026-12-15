// Invariantes de BD que Prisma NO expresa en el schema (índices únicos PARCIALES, SQL crudo en la
// migración). Si alguien regenera migraciones o hace `db push`, estos índices podrían desaparecer en
// silencio y con ellos la garantía anti doble-despacho. Se prueban contra el catálogo real de
// Postgres (pg_indexes): existencia, unicidad, columna y predicado parcial.
import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

type FilaIndice = { indexname: string; tablename: string; indexdef: string };

async function definicionDe(nombre: string): Promise<FilaIndice | undefined> {
  const filas = await prisma.$queryRaw<FilaIndice[]>`
    SELECT indexname, tablename, indexdef FROM pg_indexes
    WHERE schemaname = current_schema() AND indexname = ${nombre}`;
  return filas[0];
}

describe("índices únicos parciales (pg_indexes)", () => {
  it("uniq_reclamo_activo: UNIQUE sobre reclamo(itemId) WHERE estado = 'ACTIVO'", async () => {
    const idx = await definicionDe("uniq_reclamo_activo");
    expect(idx, "el índice no existe: sin él, dos orgs pueden reclamar el mismo item").toBeDefined();
    expect(idx!.tablename).toBe("reclamo");
    expect(idx!.indexdef).toMatch(/CREATE UNIQUE INDEX/);
    expect(idx!.indexdef).toMatch(/\("itemId"\)/);
    expect(idx!.indexdef).toMatch(/WHERE.*estado.*'ACTIVO'/);
  });

  it("uniq_relay_abierta: UNIQUE sobre relay_session(reclamoId) WHERE estado = 'ABIERTA'", async () => {
    const idx = await definicionDe("uniq_relay_abierta");
    expect(idx, "el índice no existe: sin él, un reclamo puede abrir dos hilos de relay").toBeDefined();
    expect(idx!.tablename).toBe("relay_session");
    expect(idx!.indexdef).toMatch(/CREATE UNIQUE INDEX/);
    expect(idx!.indexdef).toMatch(/\("reclamoId"\)/);
    expect(idx!.indexdef).toMatch(/WHERE.*estado.*'ABIERTA'/);
  });
});
