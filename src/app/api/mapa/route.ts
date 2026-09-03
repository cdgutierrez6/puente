import { agregadoMapa } from "@/core/zones/mapa";

/**
 * GET /api/mapa — agregado público por zona (sin PII). Alimenta el mapa de estado.
 * Cacheable brevemente: refleja el estado agregado, no datos individuales.
 */
export async function GET() {
  const zonas = await agregadoMapa();
  return Response.json(
    { data: zonas },
    { headers: { "Cache-Control": "public, max-age=30, stale-while-revalidate=120" } },
  );
}
