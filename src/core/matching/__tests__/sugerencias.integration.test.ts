import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { sugerenciasDePanel } from "../sugerencias";
import { revocarOrganizacion } from "../../organizaciones/aprobacion";

const prisma = new PrismaClient();
const DEPTO = "94";
const MPIO = "94001";
let incidenteId: string;
let orgAprobId: string;
let orgPendId: string;

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ6" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "SUG TEST", tipo: "MUNICIPIO" },
    update: {},
  });
  incidenteId = (await prisma.incidente.create({ data: { nombre: "sug test", tipo: "OTRO", fase: "AGUDA" } })).id;
  await prisma.caso.create({
    data: {
      incidenteId, codMpio: MPIO, viaIntake: "TERCERO", baseLicitud: "INTERES_VITAL",
      items: { create: [{ categoria: "AGUA_POTABLE", urgencia: "URGENTE", estado: "NUEVO" }] },
    },
  });
  orgAprobId = (await prisma.organizacion.create({
    data: {
      nombre: "Org Aprobada", nivelVerificacion: "BASICA",
      ofertas: { create: [{ categorias: ["AGUA_POTABLE"], descripcion: "agua", zonaCodMpio: [MPIO], activa: true }] },
    },
  })).id;
  orgPendId = (await prisma.organizacion.create({
    data: {
      nombre: "Org Pendiente", nivelVerificacion: "NO_VERIFICADA",
      ofertas: { create: [{ categorias: ["AGUA_POTABLE"], descripcion: "agua", zonaCodMpio: [MPIO], activa: true }] },
    },
  })).id;
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { incidenteId } });
  await prisma.ofertaAyuda.deleteMany({ where: { organizacionId: { in: [orgAprobId, orgPendId] } } });
  await prisma.organizacion.deleteMany({ where: { id: { in: [orgAprobId, orgPendId] } } });
  await prisma.incidente.delete({ where: { id: incidenteId } }).catch(() => {});
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("sugerenciasDePanel", () => {
  it("sugiere la org APROBADA que cubre la necesidad; excluye la NO_VERIFICADA", async () => {
    const sug = await sugerenciasDePanel(prisma, incidenteId);
    expect(sug).toHaveLength(1);
    const orgs = sug[0].candidatos.map((c) => c.organizacion);
    expect(orgs).toContain("Org Aprobada");
    expect(orgs).not.toContain("Org Pendiente");
  });

  // Este test corre AL FINAL: revoca la única org aprobada. Cierra el ciclo aprobar→operar→revocar
  // a nivel de EFECTO en el matching, y de paso cubre "sólo quedan orgs no aprobadas → sin sugerencias".
  it("tras revocar la org aprobada, deja de sugerirla (y sin aprobadas → sin sugerencias)", async () => {
    await revocarOrganizacion(orgAprobId, { prisma });
    const sug = await sugerenciasDePanel(prisma, incidenteId);
    expect(sug).toHaveLength(0);
  });
});
