import { agregadoMapa } from "@/core/zones/mapa";
import { chequearLimite } from "@/lib/ratelimit";

/**
 * GET /api/mapa — agregado público por zona (sin PII, con piso de k-anonimato).
 * Rate-limit por IP para frenar scraping temporal del estado. Falla cerrado: ante error,
 * responde vacío (nunca stack). Cacheable brevemente.
 */
function ip(req: Request): string {
  return req.headers.get("x-real-ip") ?? "desconocida";
}

export async function GET(req: Request) {
  const limite = chequearLimite(`mapa:${ip(req)}`, 60, 60_000);
  if (!limite.permitido) {
    return Response.json({ error: "Demasiadas solicitudes." }, { status: 429 });
  }

  try {
    const zonas = await agregadoMapa();
    return Response.json(
      { data: zonas },
      { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
    );
  } catch (err) {
    console.error("[GET /api/mapa] error:", err instanceof Error ? err.message : "desconocido");
    return Response.json({ data: [] }, { status: 200 });
  }
}
