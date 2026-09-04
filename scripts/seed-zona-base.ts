/**
 * Seed de capas ESTRUCTURALES por zona (ZonaBase) con DATOS REALES:
 *  - IPM: incidencia de pobreza multidimensional censal DANE (CNPV 2018), (%)/100.
 *  - amenaza: coeficiente Aa de la NSR-10 (Apéndice A-4) normalizado Aa/0.40 (cap 1.0).
 * Fuentes públicas oficiales, agregadas por municipio, SIN PII. Idempotente (upsert).
 *
 * Uso: npm run seed:zonas
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const FUENTE_IPM = "DANE — IPM censal municipal (CNPV 2018)";
const FUENTE_AMENAZA = "NSR-10 Apéndice A-4 (Aa) — normalizado Aa/0.40";

// codMpio → [ipm 0..1, amenaza 0..1]. Datos del workflow de investigación (valores oficiales).
const DATA: Record<string, { nombre: string; ipm: number; amenaza: number }> = {
  "66001": { nombre: "Pereira", ipm: 0.151, amenaza: 0.625 },
  "66170": { nombre: "Dosquebradas", ipm: 0.137, amenaza: 0.625 },
  "66682": { nombre: "Santa Rosa de Cabal", ipm: 0.212, amenaza: 0.625 },
  "66400": { nombre: "La Virginia", ipm: 0.19, amenaza: 0.625 },
  "66075": { nombre: "Balboa", ipm: 0.316, amenaza: 0.625 },
  "66440": { nombre: "Marsella", ipm: 0.333, amenaza: 0.625 },
  "66045": { nombre: "Apía", ipm: 0.336, amenaza: 0.75 },
  "66088": { nombre: "Belén de Umbría", ipm: 0.356, amenaza: 0.625 },
  "66318": { nombre: "Guática", ipm: 0.365, amenaza: 0.625 },
  "66383": { nombre: "La Celia", ipm: 0.375, amenaza: 0.75 },
  "66687": { nombre: "Santuario", ipm: 0.399, amenaza: 0.75 },
  "66594": { nombre: "Quinchía", ipm: 0.414, amenaza: 0.625 },
  "66456": { nombre: "Mistrató", ipm: 0.653, amenaza: 0.75 },
  "66572": { nombre: "Pueblo Rico", ipm: 0.705, amenaza: 0.75 },
  "17001": { nombre: "Manizales", ipm: 0.139, amenaza: 0.625 },
  "63001": { nombre: "Armenia", ipm: 0.144, amenaza: 0.625 },
  "05001": { nombre: "Medellín", ipm: 0.128, amenaza: 0.375 },
};

async function main() {
  let ok = 0;
  let faltantes = 0;
  for (const [codMpio, d] of Object.entries(DATA)) {
    const existe = await prisma.municipio.findUnique({ where: { codDane: codMpio }, select: { codDane: true } });
    if (!existe) {
      console.warn(`⚠️  municipio ${codMpio} no está en la geografía — omitido`);
      faltantes++;
      continue;
    }
    await prisma.zonaBase.upsert({
      where: { codMpio },
      create: {
        codMpio,
        ipm: d.ipm,
        amenaza: d.amenaza,
        ipmPctRaw: Math.round(d.ipm * 1000) / 10, // % oficial
        aaRaw: Math.round(d.amenaza * 0.4 * 100) / 100, // Aa crudo
        fuenteIpm: FUENTE_IPM,
        fuenteAmenaza: FUENTE_AMENAZA,
      },
      update: { ipm: d.ipm, amenaza: d.amenaza, fuenteIpm: FUENTE_IPM, fuenteAmenaza: FUENTE_AMENAZA },
    });
    ok++;
  }
  console.log(`✅ ZonaBase sembrada: ${ok} municipios con IPM + amenaza reales${faltantes ? ` (${faltantes} faltantes)` : ""}.`);
  console.log("Fuentes: DANE (IPM CNPV 2018) · NSR-10 Apéndice A-4 (amenaza sísmica). Exposición: pendiente.");
}

main()
  .catch((e) => {
    console.error("❌ Seed ZonaBase falló:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
