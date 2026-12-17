/**
 * Seed base de Prisma: incidente ACTIVO + usuario coordinador + organización demo.
 * La geografía se siembra aparte con `npm run seed:geo`. Los casos de ejemplo, con
 * `npm run db:seed:demo` (prisma/seed-demo.ts).
 *
 * Uso: npx prisma db seed. Requiere DEMO_COORD_PASSWORD (12+ caracteres): no hay contraseña
 * por defecto en el repo y el seed aborta si falta. Nunca se imprime.
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hashearPassword } from "../src/lib/password";
import { exigirEntornoSeedDemo } from "../src/core/demo/guardias";
import { asegurarIncidenteDemo } from "../src/core/demo/sembrar";

const prisma = new PrismaClient();

const COORD_EMAIL = "coordinador@puente.co";

async function main() {
  // Guards de seguridad: producción solo con SEED_DEMO=1, nunca en piloto/produccion, y la
  // contraseña llega de env (aborta si falta).
  const password = exigirEntornoSeedDemo(process.env);

  // Incidente activo (simulacro, id determinista: coincide con el que usa `db:seed:demo`).
  const activo = await prisma.incidente.findFirst({ where: { fase: { not: "CERRADO" } } });
  if (!activo) {
    await asegurarIncidenteDemo(prisma);
    console.log("✅ Incidente activo: simulacro de demostración");
  }

  // Organización demo (verificada alta → puede ver contacto directo).
  const org = await prisma.organizacion.upsert({
    where: { id: "00000000-0000-0000-0000-000000000001" },
    create: {
      id: "00000000-0000-0000-0000-000000000001",
      nombre: "Cruz de Ayuda (demo)",
      nivelVerificacion: "VERIFICADA_ALTA",
      acuerdoDatosAceptadoEn: new Date(),
      contactoEmail: "contacto@cruzayuda.demo",
    },
    update: {},
  });

  // Usuario coordinador demo.
  const existe = await prisma.user.findUnique({ where: { email: COORD_EMAIL } });
  if (!existe) {
    await prisma.user.create({
      data: {
        email: COORD_EMAIL,
        nombre: "Coordinador Demo",
        rol: "COORDINADOR",
        passwordHash: await hashearPassword(password),
        organizacionId: org.id,
      },
    });
    console.log(`✅ Coordinador demo creado: ${COORD_EMAIL} (la contraseña es DEMO_COORD_PASSWORD)`);
  } else {
    console.log(`Coordinador ${COORD_EMAIL} ya existe.`);
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed base falló:", e instanceof Error ? e.message : "error desconocido");
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
