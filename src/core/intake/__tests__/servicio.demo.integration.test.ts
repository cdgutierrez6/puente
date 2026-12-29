import { vi, describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

// Si el intake demo llegara a invocar a la IA, esta función revienta el test: es la prueba de que
// el texto de un visitante no sale hacia un tercero aunque exista ANTHROPIC_API_KEY.
const { iaProhibida } = vi.hoisted(() => ({
  iaProhibida: vi.fn(async () => {
    throw new Error("motorIA no debe invocarse en modo demo");
  }),
}));
vi.mock("../../triage/ia", () => ({ motorIA: { clasificar: iaProhibida } }));
vi.stubEnv("ANTHROPIC_API_KEY", "sk-test-demo-no-debe-usarse");
vi.stubEnv("TRIAGE_IA_AUTORIZADA", "true");

import { registrarSolicitud, IntakeError } from "../servicio";
import { CASO_DEMO_TTL_HORAS } from "../derivar";
import { ID_INCIDENTE_DEMO } from "../../demo/constantes";

/**
 * Intake en MODO DEMO contra Postgres real (fixtures propios, limpieza al final).
 * Verifica lo que importa del demo: 0 PII persistida, solo en simulacro, TTL de 24 h, sin IA.
 */
const prisma = new PrismaClient();
const DEPTO = "98";
const MPIO = "98001";
let simulacroId: string;
let realId: string;

const entrada = (texto: string, extra: Record<string, unknown> = {}) => ({
  texto,
  codMpio: MPIO,
  viaIntake: "TERCERO" as const,
  canal: "WEB" as const,
  consentimiento: false,
  ...extra,
});

beforeAll(async () => {
  await prisma.departamento.upsert({ where: { codDane: DEPTO }, create: { codDane: DEPTO, nombre: "ZZ TEST DEMO" }, update: {} });
  await prisma.municipio.upsert({
    where: { codDane: MPIO },
    create: { codDane: MPIO, codDepto: DEPTO, nombre: "TEST MPIO DEMO", tipo: "MUNICIPIO" },
    update: {},
  });
  // El intake sin datos reales solo admite el simulacro de ejemplo (el que borra el reinicio diario).
  const previo = await prisma.incidente.findUnique({ where: { id: ID_INCIDENTE_DEMO } });
  simulacroId = previo ? "" : ID_INCIDENTE_DEMO;
  await prisma.incidente.upsert({
    where: { id: ID_INCIDENTE_DEMO },
    create: { id: ID_INCIDENTE_DEMO, nombre: "TEST simulacro intake demo", tipo: "OTRO", esSimulacro: true },
    update: { esSimulacro: true, fase: "AGUDA", cerradoEn: null, iniciadoEn: new Date() },
  });
});

afterAll(async () => {
  await prisma.caso.deleteMany({ where: { codMpio: MPIO } });
  await prisma.incidente.deleteMany({ where: { id: { in: [simulacroId, realId].filter(Boolean) } } });
  await prisma.municipio.delete({ where: { codDane: MPIO } }).catch(() => {});
  await prisma.departamento.delete({ where: { codDane: DEPTO } }).catch(() => {});
  await prisma.$disconnect();
});

describe("registrarSolicitud — modo demo", () => {
  it("crea el caso en el simulacro, SIN fila de contacto ni texto original, con TTL de 24 h", async () => {
    const antes = await prisma.casoContacto.count();
    const ahora = new Date();
    const res = await registrarSolicitud(entrada("Hay un niño atrapado y sin agua"), { prisma, modo: "demo", ahora });

    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: res.casoId }, include: { contacto: true, items: true } });
    expect(caso.incidenteId).toBe(ID_INCIDENTE_DEMO);
    expect(caso.contacto).toBeNull();
    expect(await prisma.casoContacto.count()).toBe(antes);
    expect(res.fuenteTriage).toBe("REGLAS");
    expect(caso.prioridadNivel).toBe("CRITICO"); // el triaje por reglas sigue funcionando
    const horas = (caso.caducaPiiAt!.getTime() - ahora.getTime()) / 3_600_000;
    expect(horas).toBe(CASO_DEMO_TTL_HORAS);
    expect(caso.caducaEn!.getTime()).toBe(caso.caducaPiiAt!.getTime());
    expect(iaProhibida).not.toHaveBeenCalled();
  });

  it("422 y CERO filas cuando trae teléfono, nombre, dirección o PII en el texto", async () => {
    const casosAntes = await prisma.caso.count({ where: { codMpio: MPIO } });
    const contactoAntes = await prisma.casoContacto.count();
    const rechazadas = [
      entrada("agua", { contacto: { telefono: "3001234567" } }),
      entrada("agua", { contacto: { nombre: "Ana" } }),
      entrada("agua", { contacto: { direccionExacta: "x" } }),
      entrada("llámenme al 3001234567"),
      entrada("mi cédula 1234567890"),
      entrada("ana@correo.com necesita agua"),
    ];
    for (const r of rechazadas) {
      const err = await registrarSolicitud(r, { prisma, modo: "demo" }).catch((e) => e);
      expect(err).toBeInstanceOf(IntakeError);
      expect((err as IntakeError).codigo).toBe("DATOS_PERSONALES_EN_DEMO");
    }
    expect(await prisma.caso.count({ where: { codMpio: MPIO } })).toBe(casosAntes);
    expect(await prisma.casoContacto.count()).toBe(contactoAntes);
    expect(iaProhibida).not.toHaveBeenCalled();
  });

  it("rechaza (sin escribir) si el incidente activo NO es un simulacro", async () => {
    realId = (await prisma.incidente.create({ data: { nombre: "TEST incidente REAL demo", tipo: "OTRO" } })).id;
    const antes = await prisma.caso.count({ where: { codMpio: MPIO } });
    const err = await registrarSolicitud(entrada("necesitamos agua"), { prisma, modo: "demo" }).catch((e) => e);
    expect((err as IntakeError).codigo).toBe("NO_INCIDENTE_ACTIVO");
    expect(await prisma.caso.count({ where: { codMpio: MPIO } })).toBe(antes);
    await prisma.incidente.delete({ where: { id: realId } });
    realId = "";
  });

  it("rechaza (sin escribir) si el activo es OTRO simulacro, que el reinicio diario no borra", async () => {
    realId = (
      await prisma.incidente.create({
        data: { nombre: "TEST otro simulacro", tipo: "OTRO", esSimulacro: true, iniciadoEn: new Date(Date.now() + 60_000) },
      })
    ).id;
    const antes = await prisma.caso.count({ where: { codMpio: MPIO } });
    const err = await registrarSolicitud(entrada("necesitamos agua"), { prisma, modo: "demo" }).catch((e) => e);
    expect((err as IntakeError).codigo).toBe("NO_INCIDENTE_ACTIVO");
    expect(await prisma.caso.count({ where: { codMpio: MPIO } })).toBe(antes);
    await prisma.incidente.delete({ where: { id: realId } });
    realId = "";
  });

  it("no guarda el texto del visitante (ni un nombre, que el detector no reconoce) y rotula el caso como ejemplo", async () => {
    const res = await registrarSolicitud(entrada("Soy Zutanita Perengana y necesitamos agua junto al puente azul"), {
      prisma,
      modo: "demo",
    });
    const caso = await prisma.caso.findUniqueOrThrow({
      where: { id: res.casoId },
      include: { contacto: true, items: true, consentimiento: true },
    });
    expect(JSON.stringify(caso)).not.toMatch(/Zutanita|Perengana|puente azul/i);
    expect(caso.resumenPublico).toMatch(/^\[Ejemplo\] /);
  });

  it("en piloto el comportamiento NO cambia: persiste contacto y texto original", async () => {
    const res = await registrarSolicitud(
      entrada("Llamar a Ana al 3001234567", { contacto: { telefono: "3001234567" } }),
      { prisma, modo: "piloto" },
    );
    const caso = await prisma.caso.findUniqueOrThrow({ where: { id: res.casoId }, include: { contacto: true } });
    expect(caso.contacto?.telefono).toBe("3001234567");
    expect(caso.contacto?.textoOriginal).toContain("Ana");
  });
});
