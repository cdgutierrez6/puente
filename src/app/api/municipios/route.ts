import { prisma } from "@/lib/db";

/**
 * GET /api/municipios — lista ligera para poblar el selector del formulario.
 * Datos geográficos estables → cacheables agresivamente.
 */
export async function GET() {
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

  return Response.json(
    { data },
    { headers: { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" } },
  );
}
