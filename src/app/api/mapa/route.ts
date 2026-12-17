import { agregadoMapa } from "@/core/zones/mapa";
import { consumirLimite, respuestaLimite } from "@/lib/ratelimit";
import { log } from "@/lib/log";
import { ipDe } from "@/lib/ip";

/**
 * GET /api/mapa — agregado público por zona (sin PII, con piso de k-anonimato).
 * Rate-limit por IP para frenar scraping temporal del estado. Es la ÚNICA ruta que falla ABIERTO
 * si el limitador cae (dato público agregado: preferimos disponibilidad; el error queda en el log).
 * Ante error del agregado responde vacío (nunca stack). Cacheable brevemente.
 */
export async function GET(req: Request) {
  const limite = await consumirLimite({
    clave: `mapa:${ipDe(req)}`,
    maximo: 60,
    ventanaMs: 60_000,
    alFallar: "abrir",
    ambito: "mapa",
  });
  if (!limite.permitido) return respuestaLimite(limite, "Demasiadas solicitudes.");

  try {
    const zonas = await agregadoMapa();
    return Response.json(
      { data: zonas },
      { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
    );
  } catch (err) {
    log.conPeticion(req).error("mapa.error", { err });
    return Response.json({ data: [] }, { status: 200 });
  }
}
