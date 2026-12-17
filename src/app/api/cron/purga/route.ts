import { createHash, timingSafeEqual } from "node:crypto";
import { ejecutarMantenimiento, PRESUPUESTO_MS } from "@/core/mantenimiento";
import { getServerEnv } from "@/lib/env";
import { prisma } from "@/lib/db";
import { log } from "@/lib/log";

// Prisma necesita Node (no edge) y la purga no debe prerenderizarse ni cachearse.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Next exige un literal aquí. Debe quedar por encima de PRESUPUESTO_MS (lo verifica el test).
export const maxDuration = 60;

const SIN_CACHE = { "Cache-Control": "no-store" } as const;

/**
 * Compara el header Authorization con `Bearer <secreto>` en tiempo constante. Se comparan los
 * SHA-256 de ambos: timingSafeEqual exige igual longitud y así no se filtra la del secreto.
 */
function autorizado(req: Request, secreto: string): boolean {
  const recibido = req.headers.get("authorization") ?? "";
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(recibido), hash(`Bearer ${secreto}`));
}

/**
 * GET /api/cron/purga — barrido de retención (Ley 1581). Lo invoca Vercel Cron, que envía
 * `Authorization: Bearer $CRON_SECRET`. Falla CERRADO: sin secreto configurado no se ejecuta
 * nada (500, no 401, para que el despliegue mal configurado se note y no parezca un ataque).
 */
export async function GET(req: Request) {
  const logger = log.conPeticion(req);

  let secreto: string | undefined;
  try {
    secreto = getServerEnv().CRON_SECRET;
  } catch (err) {
    logger.error("cron.purga.config_invalida", { err });
    return Response.json({ error: "configuracion" }, { status: 500, headers: SIN_CACHE });
  }
  if (!secreto) {
    logger.error("cron.purga.sin_secreto");
    return Response.json({ error: "configuracion" }, { status: 500, headers: SIN_CACHE });
  }
  if (!autorizado(req, secreto)) {
    logger.warn("cron.purga.no_autorizado");
    return Response.json({ error: "no autorizado" }, { status: 401, headers: SIN_CACHE });
  }

  try {
    const r = await ejecutarMantenimiento(prisma, { presupuestoMs: PRESUPUESTO_MS });
    // Solo conteos y nombres de tarea: nada que identifique a un caso o persona.
    logger.info("cron.purga.resultado", {
      purgados: r.purgados,
      restantes: r.restantes,
      porTarea: r.porTarea,
      presupuestoAgotado: r.presupuestoAgotado,
      fallos: r.fallos,
    });
    const status = r.fallos.length > 0 ? 500 : 200;
    return Response.json(
      { purgados: r.purgados, restantes: r.restantes, presupuestoAgotado: r.presupuestoAgotado, fallos: r.fallos.length },
      { status, headers: SIN_CACHE },
    );
  } catch (err) {
    logger.error("cron.purga.fallo", { err });
    return Response.json({ error: "interno" }, { status: 500, headers: SIN_CACHE });
  }
}
