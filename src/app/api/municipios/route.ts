import { prisma } from "@/lib/db";
import { log } from "@/lib/log";

/**
 * Cache de la lista: los municipios (DIVIPOLA) no cambian entre despliegues. `immutable` evita que
 * el navegador revalide al recargar (ahorra una petición con mala señal); `s-maxage` + SWR dejan
 * que el CDN la sirva sin tocar la base. Si algún día cambia el catálogo, se versiona la URL.
 */
const CACHE_MUNICIPIOS = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800, immutable";

/** GET /api/municipios — lista ligera para el combobox del formulario de solicitud. */
export async function GET() {
  try {
    const municipios = await prisma.municipio.findMany({
      where: { tipo: "MUNICIPIO" },
      select: { codDane: true, nombre: true, departamento: { select: { nombre: true } } },
      orderBy: [{ departamento: { nombre: "asc" } }, { nombre: "asc" }],
    });

    const data = municipios.map((m) => ({
      codDane: m.codDane,
      nombre: m.nombre,
      depto: m.departamento.nombre,
    }));

    return Response.json({ data }, { headers: { "Cache-Control": CACHE_MUNICIPIOS } });
  } catch (err) {
    // Un fallo NUNCA se cachea: si el CDN guardara el 503, la lista quedaría rota para todos.
    log.error("municipios.error", { err });
    return Response.json(
      { error: "No se pudo cargar la lista de municipios." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
