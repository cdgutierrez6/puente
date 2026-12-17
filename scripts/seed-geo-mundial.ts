/**
 * Siembra `geo_unidad` (migración M1) desde las tablas DANE que ya existen. Requiere haber corrido
 * antes `npm run seed:geo` (Departamento/Municipio). Idempotente; nunca borra (ADR-0004).
 *
 * Solo Colombia por ahora: los demás países llegarán con el ETL de GeoNames (scripts/geo, T3.1),
 * que debe decidir país a país el nivel publicable tras revisión humana.
 *
 * Uso: npx tsx scripts/seed-geo-mundial.ts [--sin-casos]
 *   --sin-casos  no rellena Caso.geoUnidadId (por defecto sí, solo filas en null).
 */
import { PrismaClient } from "@prisma/client";
import { auditarGeoColombia } from "../src/core/geo/auditoria";
import { sincronizarGeoColombia } from "../src/core/geo/sincronizar";
import { DANE_DIVIPOLA } from "./geo/fuentes";

const prisma = new PrismaClient();

async function main() {
  const rellenarCasos = !process.argv.includes("--sin-casos");
  const r = await sincronizarGeoColombia(prisma, DANE_DIVIPOLA, { rellenarCasos });
  console.log(
    `geo_unidad: ${r.departamentos} departamentos, ${r.municipios} municipios, ${r.retiradas} retiradas, ${r.casosEnlazados} casos enlazados.`,
  );

  // Verificar lo que acabamos de hacer: el invariante es la razón de ser de este seed.
  const informe = await auditarGeoColombia(prisma);
  if (informe.violaciones.length > 0 || informe.casosIncoherentes > 0) {
    console.error("Invariante Municipio <-> GeoUnidad ROTO:", informe.violaciones.slice(0, 10), `casos incoherentes: ${informe.casosIncoherentes}`);
    process.exitCode = 1;
    return;
  }
  console.log("Invariante Municipio <-> GeoUnidad: OK.");
  console.log(DANE_DIVIPOLA.atribucion); // ya empieza por "Fuente:"
}

main()
  .catch((e: Error) => {
    console.error("Seed de geografía mundial falló:", e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
