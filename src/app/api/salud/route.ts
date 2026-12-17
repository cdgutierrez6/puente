import { prisma } from "@/lib/db";
import { log } from "@/lib/log";
import { modoActual } from "@/lib/modo";

/** Sin esto Next podría prerenderizar la ruta en build y "verificar" una BD que ya no existe. */
export const dynamic = "force-dynamic";

const TIMEOUT_BD_MS = 3_000;

const SIN_CACHE = { "Cache-Control": "no-store" } as const;

/** Rechaza si la BD no responde a tiempo: una sonda colgada es peor que una sonda en rojo. */
function conTimeout<T>(promesa: Promise<T>, ms: number): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout>;
  const limite = new Promise<never>((_, reject) => {
    temporizador = setTimeout(() => reject(new Error("timeout")), ms);
  });
  return Promise.race([promesa, limite]).finally(() => clearTimeout(temporizador));
}

/**
 * GET /api/salud — sonda de readiness: confirma que la BD responde.
 * Respuesta mínima y pública: modo y commit no son sensibles; ante fallo NO se devuelve causa
 * (los detalles van al log con el requestId).
 */
export async function GET(req: Request) {
  const logger = log.conPeticion(req);
  try {
    await conTimeout(prisma.$queryRaw`SELECT 1`, TIMEOUT_BD_MS);
    return Response.json(
      {
        db: "ok",
        modo: modoActual(),
        version: process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
      },
      { headers: SIN_CACHE },
    );
  } catch (err) {
    logger.error("salud.bd_fallo", { err });
    return Response.json({ db: "error" }, { status: 503, headers: SIN_CACHE });
  }
}
