import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { crearServicioRelay } from "../servicio";
import { crearEscenario } from "./escenario";

/**
 * Matriz IDOR del relay: actor × sesión × operación. Ninguna combinación ajena puede leer ni
 * escribir, y el rechazo es siempre el mismo y no filtra contenido: NO_AUTORIZADO (403) si la
 * sesión existe y no es del actor, SIN_SESION (404) si no existe (los rutas lo mapean así).
 * Los UUID v4 hacen inviable enumerar sesiones, por lo que distinguir 403 de 404 no es un oráculo
 * explotable; lo que importa es que NUNCA haya un 200 ni un cuerpo con datos.
 */

const prisma = new PrismaClient();
const svc = crearServicioRelay({ prisma, modo: "piloto" });
let esc: Awaited<ReturnType<typeof crearEscenario>>;
let hiloA: Awaited<ReturnType<Awaited<ReturnType<typeof crearEscenario>>["crearHilo"]>>;
let hiloB: typeof hiloA;

beforeAll(async () => {
  esc = await crearEscenario(prisma, "95");
  hiloA = await esc.crearHilo(esc.orgA.id, { mensajes: 1 });
  hiloB = await esc.crearHilo(esc.orgB.id, { mensajes: 1 });
});
afterAll(async () => {
  await esc.limpiar();
  await prisma.$disconnect();
});

const u = (x: { id: string; rol: string; organizacionId: string | null }) => ({
  id: x.id,
  rol: x.rol,
  organizacionId: x.organizacionId,
});

type Actor = "dueñoA" | "otraOrgB" | "sinOrg" | "coordinador";
const actores = (): Record<Actor, ReturnType<typeof u>> => ({
  dueñoA: u(esc.userA),
  otraOrgB: u(esc.userB),
  sinOrg: u(esc.sinOrg),
  coordinador: u(esc.coordinador),
});

// Resultado esperado sobre la sesión de la org A. El coordinador es privilegiado: ve todo.
const sobreSesionA: Record<Actor, "ok" | "NO_AUTORIZADO"> = {
  dueñoA: "ok",
  otraOrgB: "NO_AUTORIZADO",
  sinOrg: "NO_AUTORIZADO",
  coordinador: "ok",
};

describe("matriz IDOR — org (enviar y leer)", () => {
  for (const actor of Object.keys(sobreSesionA) as Actor[]) {
    const esperado = sobreSesionA[actor];

    it(`${actor} sobre la sesión de la org A → ${esperado} (leer)`, async () => {
      const r = await svc.listarMensajesOrg({ sesionId: hiloA.sesionId, usuario: actores()[actor] });
      if (esperado === "ok") {
        expect(r.ok).toBe(true);
      } else {
        expect(r).toEqual({ ok: false, motivo: esperado }); // exactamente eso: sin mensajes ni detalle
      }
    });

    it(`${actor} sobre la sesión de la org A → ${esperado} (escribir)`, async () => {
      const antes = await prisma.relayMessage.count({ where: { sessionId: hiloA.sesionId } });
      const r = await svc.enviarMensajeOrg({ sesionId: hiloA.sesionId, usuario: actores()[actor], cuerpo: "Vamos en camino" });
      if (esperado === "ok") {
        expect(r.ok).toBe(true);
      } else {
        expect(r).toEqual({ ok: false, motivo: esperado });
        expect(await prisma.relayMessage.count({ where: { sessionId: hiloA.sesionId } })).toBe(antes);
      }
    });

    it(`${actor} con una sesión INEXISTENTE → SIN_SESION (leer y escribir)`, async () => {
      const sesionId = randomUUID();
      expect(await svc.listarMensajesOrg({ sesionId, usuario: actores()[actor] })).toEqual({ ok: false, motivo: "SIN_SESION" });
      expect(await svc.enviarMensajeOrg({ sesionId, usuario: actores()[actor], cuerpo: "hola" })).toEqual({
        ok: false,
        motivo: "SIN_SESION",
      });
    });
  }

  it("el dueño de B no puede tocar la sesión de A, pero sí la suya (simetría)", async () => {
    expect(await svc.listarMensajesOrg({ sesionId: hiloB.sesionId, usuario: u(esc.userB) })).toMatchObject({ ok: true });
    expect(await svc.listarMensajesOrg({ sesionId: hiloB.sesionId, usuario: u(esc.userA) })).toEqual({
      ok: false,
      motivo: "NO_AUTORIZADO",
    });
  });
});

describe("matriz IDOR — víctima", () => {
  it("la víctima del caso A escribe en su hilo; la del caso B no puede escribir en el de A", async () => {
    expect(await svc.enviarMensajeVictima({ casoId: hiloA.casoId, sesionId: hiloA.sesionId, cuerpo: "Gracias" })).toMatchObject({
      ok: true,
    });
    const antes = await prisma.relayMessage.count({ where: { sessionId: hiloA.sesionId } });
    expect(await svc.enviarMensajeVictima({ casoId: hiloB.casoId, sesionId: hiloA.sesionId, cuerpo: "Intruso" })).toEqual({
      ok: false,
      motivo: "NO_AUTORIZADO",
    });
    expect(await prisma.relayMessage.count({ where: { sessionId: hiloA.sesionId } })).toBe(antes);
  });

  it("sesión inexistente → SIN_SESION", async () => {
    expect(await svc.enviarMensajeVictima({ casoId: hiloA.casoId, sesionId: randomUUID(), cuerpo: "x" })).toEqual({
      ok: false,
      motivo: "SIN_SESION",
    });
  });

  it("listarHilosVictima solo devuelve los hilos del propio caso", async () => {
    const hilos = await svc.listarHilosVictima({ casoId: hiloA.casoId });
    expect(hilos.map((h) => h.sesionId)).toEqual([hiloA.sesionId]);
    expect(await svc.listarHilosVictima({ casoId: randomUUID() })).toEqual([]);
  });
});
