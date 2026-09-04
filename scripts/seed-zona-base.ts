/**
 * Seed de capas ESTRUCTURALES por zona (ZonaBase) con DATOS REALES (DANE IPM + NSR-10 amenaza).
 * Idempotente (upsert) y valida invariantes antes de escribir. Uso: npm run seed:zonas
 */
import { PrismaClient } from "@prisma/client";
import { DATOS_ZONA_BASE, validarZonaBase, FUENTE_IPM, FUENTE_AMENAZA } from "../src/core/zones/datos-base";

const prisma = new PrismaClient();

async function main() {
  validarZonaBase(DATOS_ZONA_BASE); // falla temprano si un valor está fuera de rango

  let ok = 0;
  let faltantes = 0;
  for (const d of DATOS_ZONA_BASE) {
    const existe = await prisma.municipio.findUnique({ where: { codDane: d.codMpio }, select: { codDane: true } });
    if (!existe) {
      console.warn(`⚠️  municipio ${d.codMpio} no está en la geografía — omitido`);
      faltantes++;
      continue;
    }
    // Un único objeto para create y update → los crudos de auditoría nunca quedan stale.
    const datos = {
      ipm: d.ipm,
      amenaza: d.amenaza,
      ipmPctRaw: Math.round(d.ipm * 1000) / 10, // % oficial
      aaRaw: Math.round(d.amenaza * 0.4 * 100) / 100, // Aa crudo
      fuenteIpm: FUENTE_IPM,
      fuenteAmenaza: FUENTE_AMENAZA,
    };
    await prisma.zonaBase.upsert({
      where: { codMpio: d.codMpio },
      create: { codMpio: d.codMpio, ...datos },
      update: datos,
    });
    ok++;
  }
  console.log(`✅ ZonaBase sembrada: ${ok} municipios con IPM + amenaza reales${faltantes ? ` (${faltantes} faltantes)` : ""}.`);
  console.log("Fuentes: DANE (IPM CNPV 2018) · NSR-10 Apéndice A-4 (amenaza). Exposición: pendiente.");
}

main()
  .catch((e) => {
    console.error("❌ Seed ZonaBase falló:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
