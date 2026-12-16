import { createHash, timingSafeEqual } from "node:crypto";
import { ejecutarReinicioNocturno } from "@/core/demo/reinicio-nocturno";
import { restablecerDemo } from "@/core/demo/sembrar";
import { computarIndicesZona } from "@/core/zones/computo";
import { prisma } from "@/lib/db";
import { getServerEnv } from "@/lib/env";
import { log } from "@/lib/log";
import { esModoDemo } from "@/lib/modo";
import { hashearPassword } from "@/lib/password";

// Prisma y argon2 necesitan Node (no edge); el reinicio no debe prerenderizarse ni cachearse.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Next exige un literal aquí. Borra y vuelve a sembrar ~40 casos: holgado en 60 s (igual en vercel.json).
export const maxDuration = 60;

const SIN_CACHE = { "Cache-Control": "no-store" } as const;

/** Mismo esquema que /api/cron/purga: SHA-256 de ambos lados para comparar en tiempo constante. */
function autorizado(req: Request, secreto: string): boolean {
  const recibido = req.headers.get("authorization") ?? "";
  const hash = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(hash(recibido), hash(`Bearer ${secreto}`));
}

/**
 * GET /api/cron/reinicio-demo — reinicio nocturno del demo. Lo invoca Vercel Cron con
 * `Authorization: Bearer $CRON_SECRET`.
 *
 * Orden de las puertas (cada una falla cerrada):
 *  1. Fuera de PUENTE_MODO=demo → 404 SIN mirar secreto ni tocar la BD: esta ruta borra casos y en
 *     piloto/producción simplemente no existe.
 *  2. Sin CRON_SECRET → 500 (despliegue mal configurado, que se note).
 *  3. Secreto erróneo → 401.
 */
export async function GET(req: Request) {
  const logger = log.conPeticion(req);

  let secreto: string | undefined;
  let enDemo: boolean;
  try {
    enDemo = esModoDemo();
    secreto = getServerEnv().CRON_SECRET;
  } catch (err) {
    logger.error("cron.reinicio_demo.config_invalida", { err });
    return Response.json({ error: "configuracion" }, { status: 500, headers: SIN_CACHE });
  }
  if (!enDemo) return new Response(null, { status: 404, headers: SIN_CACHE });

  if (!secreto) {
    logger.error("cron.reinicio_demo.sin_secreto");
    return Response.json({ error: "configuracion" }, { status: 500, headers: SIN_CACHE });
  }
  if (!autorizado(req, secreto)) {
    logger.warn("cron.reinicio_demo.no_autorizado");
    return Response.json({ error: "no autorizado" }, { status: 401, headers: SIN_CACHE });
  }

  const r = await ejecutarReinicioNocturno({
    esModoDemo,
    passwordDemo: () => getServerEnv().DEMO_COORD_PASSWORD,
    restablecer: async (password) =>
      restablecerDemo(prisma, {
        passwordHash: await hashearPassword(password),
        calcularZonas: (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId),
      }),
    alFallar: (err) => logger.error("cron.reinicio_demo.fallo", { err }),
  });

  switch (r.estado) {
    case "ok":
      // Solo conteos: nada que identifique a un caso o persona.
      logger.info("cron.reinicio_demo.resultado", { casosEliminados: r.resumen.casosEliminados, casos: r.resumen.casos });
      return Response.json(
        { casosEliminados: r.resumen.casosEliminados, casos: r.resumen.casos },
        { status: 200, headers: SIN_CACHE },
      );
    case "incidente_real_activo":
      // 409 y no 500: no es una avería, es la protección do-no-harm actuando (no se tocó nada).
      logger.warn("cron.reinicio_demo.incidente_real_activo");
      return Response.json({ error: "incidente real activo" }, { status: 409, headers: SIN_CACHE });
    case "no_disponible":
      return new Response(null, { status: 404, headers: SIN_CACHE });
    case "sin_password":
      logger.error("cron.reinicio_demo.sin_password");
      return Response.json({ error: "configuracion" }, { status: 500, headers: SIN_CACHE });
    case "fallo":
      return Response.json({ error: "interno" }, { status: 500, headers: SIN_CACHE });
  }
}
