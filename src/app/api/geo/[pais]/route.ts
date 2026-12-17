import { archivoPais, normalizarPais } from "@/core/geo/lectura";
import { servirGeo } from "../servir";

/**
 * GET /api/geo/CO[?v=<versión>] — departamentos y, si el país es pequeño, también sus municipios.
 * El país se valida ANTES de limitar y antes de tocar disco.
 */
export async function GET(req: Request, { params }: { params: Promise<{ pais: string }> }) {
  const pais = normalizarPais((await params).pais);
  if (!pais) return Response.json({ error: "País inválido." }, { status: 404, headers: { "Cache-Control": "no-store" } });

  return servirGeo(req, "geo-pais", (m) =>
    m.paises.some((p) => p.pais === pais)
      ? { tipo: "archivo", rutaRelativa: archivoPais(m.version, pais) }
      : { tipo: "no-existe", mensaje: "No hay datos geográficos publicados para ese país." },
  );
}
