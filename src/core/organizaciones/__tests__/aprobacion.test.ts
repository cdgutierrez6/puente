import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient, NivelVerificacionOrg } from "@prisma/client";
import { aprobarOrganizacion, revocarOrganizacion, orgAprobada, listarOrganizaciones, NIVELES_OPERAN } from "../aprobacion";

describe("orgAprobada (unit)", () => {
  it("solo opera una org con nivel > NO_VERIFICADA", () => {
    expect(orgAprobada("NO_VERIFICADA")).toBe(false);
    expect(orgAprobada("BASICA")).toBe(true);
    expect(orgAprobada("VERIFICADA_ALTA")).toBe(true);
  });

  // Invariante de seguridad: allowlist, no denylist. Recorre TODO el enum y afirma que sólo estos
  // dos niveles operan. Si mañana se agrega un nivel (p.ej. SUSPENDIDA), este test lo deja FUERA por
  // omisión (fail-closed) y falla si alguien lo agrega al conjunto sin decidirlo explícitamente.
  it("es allowlist: exactamente {BASICA, VERIFICADA_ALTA} operan, el resto del enum NO", () => {
    const aprobados = Object.values(NivelVerificacionOrg).filter((n) => orgAprobada(n));
    expect(new Set(aprobados)).toEqual(new Set(["BASICA", "VERIFICADA_ALTA"]));
  });

  // SSoT: la allowlist que consume el matching (NIVELES_OPERAN) NO puede divergir de orgAprobada.
  // Si alguien agrega un nivel operable a una sola de las dos, este test rompe.
  it("NIVELES_OPERAN (usado por el matching) coincide con lo que orgAprobada aprueba", () => {
    const aprobados = Object.values(NivelVerificacionOrg).filter((n) => orgAprobada(n));
    expect(new Set(NIVELES_OPERAN)).toEqual(new Set(aprobados));
  });
});

const prisma = new PrismaClient();
let orgId: string;

afterAll(async () => {
  await prisma.organizacion.delete({ where: { id: orgId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("aprobar / revocar (integración)", () => {
  it("aprueba una org pendiente a BASICA y la revoca a NO_VERIFICADA", async () => {
    orgId = (await prisma.organizacion.create({ data: { nombre: "Org vetting test", nivelVerificacion: "NO_VERIFICADA" } })).id;

    await aprobarOrganizacion(orgId, "BASICA", { prisma });
    expect((await prisma.organizacion.findUniqueOrThrow({ where: { id: orgId } })).nivelVerificacion).toBe("BASICA");

    const lista = await listarOrganizaciones({ prisma });
    expect(lista.find((o) => o.id === orgId)?.nivel).toBe("BASICA");

    await revocarOrganizacion(orgId, { prisma });
    expect((await prisma.organizacion.findUniqueOrThrow({ where: { id: orgId } })).nivelVerificacion).toBe("NO_VERIFICADA");
  });
});
