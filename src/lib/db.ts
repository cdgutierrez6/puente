import { PrismaClient } from "@prisma/client";
import { getServerEnv } from "./env";

/**
 * Cliente Prisma como singleton, configurado desde el esquema validado (`env.ts`), no desde
 * `process.env` directo: una sola fuente de verdad y el mismo fail-fast que el resto.
 *
 * DATABASE_URL debe ser la conexión POOLED (pgbouncer) en serverless: cada lambda abre pocas
 * conexiones. DIRECT_URL solo lo usan las migraciones (vía `directUrl` del schema), no el runtime.
 *
 * Por qué el cache en globalThis es SOLO fuera de producción: en desarrollo Next recarga módulos
 * en caliente y cada recarga crearía un cliente nuevo (agotando conexiones). En producción cada
 * instancia carga el módulo una vez, así que el singleton de módulo basta; guardarlo en
 * globalThis allí no aportaría nada y compartiría estado entre contextos sin necesidad.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function crearCliente(): PrismaClient {
  const env = getServerEnv();
  return new PrismaClient({
    datasources: { db: { url: env.DATABASE_URL } },
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? crearCliente();

if (getServerEnv().NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
