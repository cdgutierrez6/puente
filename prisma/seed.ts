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
  // Incidente activo.
  const activo = await prisma.incidente.findFirst({ where: { fase: { not: "CERRADO" } } });
  if (!activo) {
    const inc = await prisma.incidente.create({
      data: {
        nombre: "Preparación general",
        tipo: "OTRO",
        fase: "AGUDA",
        descripcion: "Incidente base para preparación / pruebas.",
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
