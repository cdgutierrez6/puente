import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma como singleton. En desarrollo, Next recarga módulos y crearía múltiples
 * clientes (agotando conexiones); lo cacheamos en globalThis para evitarlo.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
