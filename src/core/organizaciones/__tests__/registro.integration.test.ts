import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { registrarOrganizacion, RegistroError } from "../registro";
import type { RegistroOrg } from "../schema";

const prisma = new PrismaClient();
const emails: string[] = [];

function input(email: string): RegistroOrg {
  emails.push(email);
  return {
    nombre: "Colectivo Prueba",
    contactoNombre: "Ana",
    email,
    password: "clave-segura-123",
    descripcion: "Podemos aportar agua y logística en la zona.",
    categorias: ["AGUA_POTABLE", "ALIMENTOS"],
    zonaCobertura: [],
    acuerdoDatos: true,
  };
}

afterAll(async () => {
  // Limpieza: usuarios y organizaciones creadas (la oferta cae por SetNull; la borramos aparte).
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { organizacionId: true } });
  const orgIds = users.map((u) => u.organizacionId).filter((x): x is string => x !== null);
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.ofertaAyuda.deleteMany({ where: { organizacionId: { in: orgIds } } });
  await prisma.organizacion.deleteMany({ where: { id: { in: orgIds } } });
  await prisma.$disconnect();
});

describe("registrarOrganizacion", () => {
  it("crea la org NO_VERIFICADA + usuario VOLUNTARIO + oferta, en una transacción", async () => {
    const email = `org-${Date.now()}@test.co`;
    const { organizacionId } = await registrarOrganizacion(input(email), { prisma });

    const org = await prisma.organizacion.findUniqueOrThrow({
      where: { id: organizacionId },
      include: { miembros: true, ofertas: true },
    });
    expect(org.nivelVerificacion).toBe("NO_VERIFICADA"); // pendiente, no opera aún
    expect(org.acuerdoDatosAceptadoEn).not.toBeNull();
    expect(org.miembros).toHaveLength(1);
    expect(org.miembros[0].rol).toBe("VOLUNTARIO");
    expect(org.miembros[0].passwordHash).toBeTruthy();
    expect(org.ofertas[0].categorias).toContain("AGUA_POTABLE");
  });

  it("rechaza un correo ya registrado (EMAIL_EN_USO)", async () => {
    const email = `dup-${Date.now()}@test.co`;
    await registrarOrganizacion(input(email), { prisma });
    await expect(registrarOrganizacion(input(email), { prisma })).rejects.toBeInstanceOf(RegistroError);
  });

  // Carrera real: dos registros del MISMO email a la vez pasan ambos el pre-chequeo, pero el unique
  // de la DB deja pasar sólo uno; el perdedor revierte la transacción (sin org/oferta huérfana).
  it("ante concurrencia crea UNA sola org y la otra revierte (P2002 + rollback atómico)", async () => {
    const email = `race-${Date.now()}@test.co`;
    const results = await Promise.allSettled([
      registrarOrganizacion(input(email), { prisma }),
      registrarOrganizacion(input(email), { prisma }),
    ]);

    const exitos = results.filter((r) => r.status === "fulfilled");
    const fallos = results.filter((r) => r.status === "rejected");
    expect(exitos).toHaveLength(1);
    expect(fallos).toHaveLength(1);
    expect((fallos[0] as PromiseRejectedResult).reason).toBeInstanceOf(RegistroError);

    // El perdedor no dejó basura: exactamente un usuario y una org/oferta para ese email.
    const users = await prisma.user.findMany({ where: { email }, select: { organizacionId: true } });
    expect(users).toHaveLength(1);
    const orgs = await prisma.organizacion.findMany({ where: { contactoEmail: email }, include: { ofertas: true } });
    expect(orgs).toHaveLength(1);
    expect(orgs[0].ofertas).toHaveLength(1);
  });
});
