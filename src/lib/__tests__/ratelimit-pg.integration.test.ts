import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { crearLimitadorPostgres } from "../ratelimit-pg";
import { contratoLimitador } from "./ratelimit.contrato";

const prisma = new PrismaClient();

beforeAll(async () => {
  await prisma.$executeRaw`DELETE FROM rate_limit`;
});

afterAll(async () => {
  await prisma.$executeRaw`DELETE FROM rate_limit`;
  await prisma.$disconnect();
});

contratoLimitador("postgres", async () => ({
  limitador: crearLimitadorPostgres(prisma),
  // El reloj es el de la BD: en vez de esperar, se corren hacia atrás las ventanas vigentes.
  avanzar: async (ms) => {
    await prisma.$executeRaw`UPDATE rate_limit SET reinicio_en = reinicio_en - (${ms}::double precision * interval '1 millisecond')`;
  },
}));

describe("adaptador Postgres", () => {
  it("el contador queda acotado en máximo + 1 bajo un flood sostenido", async () => {
    const limitador = crearLimitadorPostgres(prisma);
    const clave = `flood-${Math.random()}`;
    for (let i = 0; i < 30; i++) await limitador.consumir(clave, 3, 60_000);
    const filas = await prisma.$queryRaw<{ conteo: number }[]>`SELECT conteo FROM rate_limit WHERE clave = ${clave}`;
    expect(filas[0]!.conteo).toBe(4);
  });

  it("dos instancias del adaptador comparten el mismo contador (como dos lambdas)", async () => {
    const a = crearLimitadorPostgres(prisma);
    const b = crearLimitadorPostgres(prisma);
    const clave = `compartida-${Math.random()}`;
    await a.consumir(clave, 1, 60_000);
    expect((await b.consumir(clave, 1, 60_000)).permitido).toBe(false);
  });
});
