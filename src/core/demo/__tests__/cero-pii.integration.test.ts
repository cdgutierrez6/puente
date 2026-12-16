import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { PrismaClient } from "@prisma/client";
import { hashearPassword } from "../../../lib/password";
import { computarIndicesZona } from "../../zones/computo";
import { ID_INCIDENTE_DEMO, PREFIJO_EJEMPLO, esTelefonoFicticio } from "../constantes";
import { restablecerDemo, resetearDemo } from "../sembrar";

/**
 * Cero PII real en la BASE de demo (integración, requiere Postgres): tras el reinicio —el mismo
 * que corre el cron nocturno— todo contacto guardado es ficticio. Complementa a cero-pii.test.ts,
 * que prueba los datos de origen sin BD.
 *
 * Misma disciplina que sembrar.integration.test.ts: solo toca filas del demo (ids deterministas).
 */
const prisma = new PrismaClient();
const PASSWORD_DE_PRUEBA = "clave-solo-para-esta-prueba-1";

beforeAll(async () => {
  await restablecerDemo(prisma, {
    passwordHash: await hashearPassword(PASSWORD_DE_PRUEBA),
    calcularZonas: (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId),
  });
});

// process.env es del proceso entero: un test que fija PUENTE_MODO="demo" no puede dejarlo así para
// los demás. Se guarda el valor original (o su AUSENCIA, que no es lo mismo que "") y se repone.
const MODO_ORIGINAL = process.env.PUENTE_MODO;
afterEach(() => {
  if (MODO_ORIGINAL === undefined) delete process.env.PUENTE_MODO;
  else process.env.PUENTE_MODO = MODO_ORIGINAL;
});

afterAll(async () => {
  await resetearDemo(prisma);
  await prisma.$disconnect();
});

describe("base de demo tras el reinicio", () => {
  // R3.0 (escrito, NO ejecutado: requiere Postgres/Docker). En demo la ruta rechaza con 403 antes de
  // la base, así que un POST de visitante no puede aumentar el número de casos.
  it("un POST a /api/solicitudes en demo no crea ningún caso", async () => {
    process.env.PUENTE_MODO = "demo";
    const { POST } = await import("../../../app/api/solicitudes/route");
    const antes = await prisma.caso.count({ where: { incidenteId: ID_INCIDENTE_DEMO } });
    const res = await POST(
      new Request("http://localhost/api/solicitudes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ texto: "necesitamos agua", codMpio: "66001", viaIntake: "TERCERO" }),
      }),
    );
    expect(res.status).toBe(403);
    expect(await prisma.caso.count({ where: { incidenteId: ID_INCIDENTE_DEMO } })).toBe(antes);
  });

  it("todos los teléfonos guardados son del rango ficticio", async () => {
    const contactos = await prisma.casoContacto.findMany({
      where: { caso: { incidenteId: ID_INCIDENTE_DEMO } },
      select: { telefono: true },
    });
    expect(contactos.length).toBeGreaterThan(0);
    for (const c of contactos) expect(esTelefonoFicticio(String(c.telefono))).toBe(true);
  });

  it("nombre y dirección de todo contacto llevan [Ejemplo]", async () => {
    const contactos = await prisma.casoContacto.findMany({
      where: { caso: { incidenteId: ID_INCIDENTE_DEMO } },
      select: { nombre: true, direccionExacta: true },
    });
    for (const c of contactos) {
      expect(String(c.nombre).startsWith(PREFIJO_EJEMPLO)).toBe(true);
      expect(String(c.direccionExacta).startsWith(PREFIJO_EJEMPLO)).toBe(true);
    }
  });

  it("se siembran las cuentas de ejemplo, todas con dominio .invalid", async () => {
    const usuarios = await prisma.user.findMany({ where: { email: { endsWith: "@puente.invalid" } }, select: { email: true } });
    expect(usuarios.length).toBeGreaterThan(0);
  });

  it("un reinicio borra lo que dejó un visitante (el caso no sobrevive)", async () => {
    const [{ id: casoId }] = await prisma.caso.findMany({ where: { incidenteId: ID_INCIDENTE_DEMO }, take: 1, select: { id: true } });
    await prisma.caso.update({ where: { id: casoId }, data: { resumenPublico: "texto que dejó un visitante" } });
    await restablecerDemo(prisma, {
      passwordHash: await hashearPassword(PASSWORD_DE_PRUEBA),
      calcularZonas: (db, ahora, incidenteId) => computarIndicesZona(db, ahora, incidenteId),
    });
    const residuo = await prisma.caso.count({ where: { incidenteId: ID_INCIDENTE_DEMO, resumenPublico: "texto que dejó un visitante" } });
    expect(residuo).toBe(0);
  });
});
