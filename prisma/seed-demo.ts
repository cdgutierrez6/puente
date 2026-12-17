/**
 * Seed del demo: incidente simulacro + casos de ejemplo etiquetados "[Ejemplo]" + hilos de relay.
 * Idempotente (ids deterministas). Los datos son ficticios; los teléfonos, del rango ficticio.
 *
 * Uso:
 *   DEMO_COORD_PASSWORD=<12+ caracteres> npx tsx prisma/seed-demo.ts            # sembrar/refrescar
 *   DEMO_COORD_PASSWORD=<12+ caracteres> npx tsx prisma/seed-demo.ts --reset    # borrar lo de los
 *                                                                               # visitantes y resembrar
 * En producción exige además SEED_DEMO=1 (ver src/core/demo/guardias.ts).
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashearPassword } from "../src/lib/password";
import { exigirEntornoSeedDemo } from "../src/core/demo/guardias";
import { restablecerDemo, sembrarDemo, type CalcularZonas } from "../src/core/demo/sembrar";

async function main() {
  const password = exigirEntornoSeedDemo(process.env); // aborta antes de abrir la BD
  const prisma = new PrismaClient();
  try {
    // Import dinámico: `core/zones/computo` carga `lib/db`, que valida el entorno completo; así
    // las guardas de arriba fallan primero y con su propio mensaje.
    const { computarIndicesZona } = await import("../src/core/zones/computo");
    const calcularZonas: CalcularZonas = (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId);
    const opciones = { passwordHash: await hashearPassword(password), calcularZonas };

    if (process.argv.includes("--reset")) {
      const r = await restablecerDemo(prisma, opciones);
      console.log(`♻️  Demo restablecido: ${r.casosEliminados} casos previos eliminados.`);
      console.log(`✅ ${r.casos} casos, ${r.items} items, ${r.reclamosActivos} reclamo activo, ${r.hilos} hilos, ${r.zonas} zonas.`);
    } else {
      const r = await sembrarDemo(prisma, opciones);
      console.log(`✅ Demo sembrado: ${r.casos} casos, ${r.items} items, ${r.reclamosActivos} reclamo activo, ${r.hilos} hilos, ${r.zonas} zonas.`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error("❌ Seed demo falló:", e instanceof Error ? e.message : "error desconocido");
  process.exit(1);
});
