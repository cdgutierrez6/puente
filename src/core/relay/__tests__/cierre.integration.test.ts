import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { cerrarSesionesDeItem, cerrarSesionesDeOrg, cerrarSesionesDeReclamo, purgarRelayDeCaso } from "../cierre";
import { revocarOrganizacion } from "../../organizaciones/aprobacion";
import { liberarItem } from "../../coordinacion/servicio";
import { crearEscenario } from "./escenario";

const prisma = new PrismaClient();
let esc: Awaited<ReturnType<typeof crearEscenario>>;

beforeAll(async () => {
  esc = await crearEscenario(prisma, "94");
});
afterAll(async () => {
  await esc.limpiar();
  await prisma.$disconnect();
});

const estadoDe = async (sesionId: string) =>
  prisma.relaySession.findUniqueOrThrow({ where: { id: sesionId }, select: { estado: true, motivoCierre: true, cerradaEn: true } });
const AHORA = new Date("2026-12-15T12:00:00Z");

describe("cierre de sesiones de relay", () => {
  it("cerrarSesionesDeReclamo cierra solo las ABIERTAS de ese reclamo y es idempotente", async () => {
    const a = await esc.crearHilo(esc.orgA.id);
    const otra = await esc.crearHilo(esc.orgA.id);

    await prisma.$transaction((tx) => cerrarSesionesDeReclamo(tx, a.reclamoId, "motivo X", AHORA));
    expect(await estadoDe(a.sesionId)).toEqual({ estado: "CERRADA", motivoCierre: "motivo X", cerradaEn: AHORA });
    expect((await estadoDe(otra.sesionId)).estado).toBe("ABIERTA");

    // 2ª vez con otro motivo: no reescribe la sesión ya cerrada (el motivo original es el que cuenta).
    await prisma.$transaction((tx) => cerrarSesionesDeReclamo(tx, a.reclamoId, "motivo Y", new Date()));
    expect(await estadoDe(a.sesionId)).toMatchObject({ motivoCierre: "motivo X" });
  });

  it("cerrarSesionesDeItem cierra los hilos de cualquier reclamo del item", async () => {
    const h = await esc.crearHilo(esc.orgA.id);
    await prisma.$transaction((tx) => cerrarSesionesDeItem(tx, h.itemId, "item descartado", AHORA));
    expect(await estadoDe(h.sesionId)).toMatchObject({ estado: "CERRADA", motivoCierre: "item descartado" });
  });

  it("cerrarSesionesDeOrg cierra los hilos de ESA org y no los de otra", async () => {
    const deA = await esc.crearHilo(esc.orgA.id);
    const deB = await esc.crearHilo(esc.orgB.id);
    await prisma.$transaction((tx) => cerrarSesionesDeOrg(tx, esc.orgA.id, "org X", AHORA));
    expect((await estadoDe(deA.sesionId)).estado).toBe("CERRADA");
    expect((await estadoDe(deB.sesionId)).estado).toBe("ABIERTA");
  });
});

describe("las operaciones de negocio cierran los hilos", () => {
  it("liberar un item cierra su hilo ('reclamo liberado')", async () => {
    const h = await esc.crearHilo(esc.orgA.id);
    await liberarItem(h.reclamoId, null, { usuarioId: esc.userA.id, organizacionId: esc.orgA.id, rol: "VOLUNTARIO" }, { prisma });
    expect(await estadoDe(h.sesionId)).toMatchObject({ estado: "CERRADA", motivoCierre: "reclamo liberado" });
  });

  it("revocar la org cierra todos sus hilos ('organización revocada')", async () => {
    const orgTemp = await prisma.organizacion.create({ data: { nombre: "Org a revocar", nivelVerificacion: "BASICA" } });
    try {
      const h1 = await esc.crearHilo(orgTemp.id);
      const h2 = await esc.crearHilo(orgTemp.id);
      const ajeno = await esc.crearHilo(esc.orgB.id);

      await revocarOrganizacion(orgTemp.id, { prisma, ahora: AHORA });

      for (const h of [h1, h2]) {
        expect(await estadoDe(h.sesionId)).toMatchObject({ estado: "CERRADA", motivoCierre: "organización revocada" });
      }
      expect((await estadoDe(ajeno.sesionId)).estado).toBe("ABIERTA");
    } finally {
      await prisma.caso.deleteMany({ where: { items: { some: { reclamos: { some: { organizacionId: orgTemp.id } } } } } });
      await prisma.organizacion.delete({ where: { id: orgTemp.id } }).catch(() => {});
    }
  });

  it("purgar el relay de un caso BORRA los mensajes (PII) y EXPIRA las sesiones", async () => {
    const h = await esc.crearHilo(esc.orgA.id, { mensajes: 3 });
    const otro = await esc.crearHilo(esc.orgA.id, { mensajes: 2 });

    await prisma.$transaction((tx) => purgarRelayDeCaso(tx, h.casoId, AHORA));

    expect(await prisma.relayMessage.count({ where: { sessionId: h.sesionId } })).toBe(0);
    expect(await estadoDe(h.sesionId)).toMatchObject({ estado: "EXPIRADA", motivoCierre: "PII purgada" });
    // Otro caso no se toca.
    expect(await prisma.relayMessage.count({ where: { sessionId: otro.sesionId } })).toBe(2);
  });

  it("purgar un caso sin hilos no falla", async () => {
    const h = await esc.crearHilo(esc.orgA.id);
    await prisma.relaySession.delete({ where: { id: h.sesionId } });
    await expect(prisma.$transaction((tx) => purgarRelayDeCaso(tx, h.casoId, AHORA))).resolves.toBeUndefined();
  });
});
