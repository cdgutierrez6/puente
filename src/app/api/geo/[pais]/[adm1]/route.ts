import { archivoShard, esAdm1Valido, normalizarPais } from "@/core/geo/lectura";
import { servirGeo } from "../../servir";

/** GET /api/geo/CO/05[?v=<versión>] — municipios de un departamento, solo para países particionados. */
export async function GET(req: Request, { params }: { params: Promise<{ pais: string; adm1: string }> }) {
  const { pais: paisCrudo, adm1 } = await params;
  const pais = normalizarPais(paisCrudo);
  if (!pais || !esAdm1Valido(adm1)) {
    return Response.json({ error: "Dirección inválida." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  return servirGeo(req, "geo-adm1", (m) => {
    const entrada = m.paises.find((p) => p.pais === pais);
    if (!entrada?.particionado) {
      return { tipo: "no-existe", mensaje: "Este país no está particionado: sus municipios vienen en /api/geo/" + pais + "." };
    }
    return { tipo: "archivo", rutaRelativa: archivoShard(m.version, pais, adm1), ausenteEs404: true };
  });
}
