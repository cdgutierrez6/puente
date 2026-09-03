/**
 * Seed base de Prisma: garantiza un incidente ACTIVO para poder recibir solicitudes.
 * La geografía se siembra aparte con `npm run seed:geo` (dataset grande, fuente externa).
 *
 * Uso: npx prisma db seed  (o npm run db:migrate lo invoca en dev).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const activo = await prisma.incidente.findFirst({ where: { fase: { not: "CERRADO" } } });
  if (activo) {
    console.log(`Ya existe un incidente activo (${activo.nombre}). Nada que sembrar.`);
    return;
  }
  const incidente = await prisma.incidente.create({
    data: {
      nombre: "Preparación general",
      tipo: "OTRO",
      fase: "AGUDA",
      descripcion:
        "Incidente base para preparación / pruebas. Reemplázalo por el evento real cuando ocurra.",
    },
  });
  console.log(`✅ Incidente activo creado: ${incidente.nombre} (${incidente.id}).`);
}

main()
  .catch((e) => {
    console.error("❌ Seed base falló:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
