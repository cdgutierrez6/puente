/**
 * Seed base de Prisma: incidente ACTIVO + usuario coordinador + organización demo.
 * La geografía se siembra aparte con `npm run seed:geo`.
 *
 * Uso: npx prisma db seed. Credenciales demo solo para desarrollo.
 */
import { PrismaClient } from "@prisma/client";
import { hashearPassword } from "../src/lib/password";

const prisma = new PrismaClient();

const COORD_EMAIL = "coordinador@puente.co";
const COORD_PASS = "puente-demo-2026";

async function main() {
  // Guard de seguridad: nunca sembrar credenciales demo en producción sin opt-in explícito.
  if (process.env.NODE_ENV === "production" && !process.env.SEED_DEMO) {
    throw new Error("Seed demo bloqueado en producción (usa SEED_DEMO=1 para forzar).");
  }

  // Incidente activo.
  const activo = await prisma.incidente.findFirst({ where: { fase: { not: "CERRADO" } } });
  if (!activo) {
    const inc = await prisma.incidente.create({
      data: {
        nombre: "Simulacro — sismo (demostración)",
        tipo: "SISMO",
        fase: "AGUDA",
        esSimulacro: true,
        descripcion: "Ejercicio/DEMO sin evento real. La UI lo rotula como SIMULACRO (do-no-harm).",
      },
    });
    console.log(`✅ Incidente activo: ${inc.nombre}`);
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
        passwordHash: await hashearPassword(COORD_PASS),
        organizacionId: org.id,
      },
    });
    console.log(`✅ Coordinador demo: ${COORD_EMAIL} / ${COORD_PASS}`);
  } else {
    console.log(`Coordinador ${COORD_EMAIL} ya existe.`);
  }
}

main()
  .catch((e) => {
    console.error("❌ Seed base falló:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
