import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { purgarPiiVencida, revocarConsentimiento } from "../purga";

/** Integración: retención (purga por TTL) y revocación de consentimiento (Ley 1581). */
const prisma = new PrismaClient();
const DEPTO = "95";
const MPIO = "95001";
let incidenteId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ5" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "PURGA", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "purga test", tipo: "OTRO", fase: "AGUDA" } })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

async function crearCasoConPii(caducaPiiAt: Date | null) {
  return prisma.caso.create({
    data: {
      incidenteId,
      codMpio: MPIO,
      viaIntake: "AUTO_REPORTE",
      baseLicitud: "CONSENTIMIENTO",
      caducaPiiAt,
      contacto: { create: { telefono: "3009990000", textoOriginal: "datos sensibles" } },
      consentimiento: { create: { finalidad: "x", politicaVersion: "1.0", otorgadoEn: new Date() } },
    },
    select: { id: true },
  });
}

describe("purgarPiiVencida", () => {
  it("borra el contacto de casos con TTL vencido y marca piiPurgadoEn; deja los vigentes", async () => {
    const vencido = await crearCasoConPii(new Date(Date.now() - 1000));
    const vigente = await crearCasoConPii(new Date(Date.now() + 86_400_000));

    // NO afirmamos sobre el conteo global (purga barre TODA la DB → flaky en paralelo); las
    // aserciones específicas por caso de abajo prueban el comportamiento sin importar qué worker purgó.
    await purgarPiiVencida(prisma);

    const cV = await prisma.caso.findUniqueOrThrow({ where: { id: vencido.id }, include: { contacto: true } });
    expect(cV.contacto).toBeNull(); // PII borrada
    expect(cV.piiPurgadoEn).not.toBeNull();

    const cVig = await prisma.caso.findUniqueOrThrow({ where: { id: vigente.id }, include: { contacto: true } });
    expect(cVig.contacto).not.toBeNull(); // el vigente conserva su PII
    expect(cVig.piiPurgadoEn).toBeNull();
  });
});

describe("revocarConsentimiento", () => {
  it("marca revocadoEn y purga la PII de inmediato", async () => {
    const caso = await crearCasoConPii(new Date(Date.now() + 86_400_000));
    await revocarConsentimiento(caso.id, prisma);

    const c = await prisma.caso.findUniqueOrThrow({
      where: { id: caso.id },
      include: { contacto: true, consentimiento: true },
    });
    expect(c.contacto).toBeNull();
    expect(c.piiPurgadoEn).not.toBeNull();
    expect(c.consentimiento?.revocadoEn).not.toBeNull();
  });
});
