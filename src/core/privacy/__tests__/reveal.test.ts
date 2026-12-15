import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { crearServicioRevelacion } from "../reveal";
import type { SolicitudRevelacion } from "../contract";

/**
 * Unit de las compuertas de revelación con un doble de Prisma. La atomicidad real del tope
 * (advisory lock + Postgres) la prueba reveal.integration.test.ts: un doble no puede probar
 * concurrencia.
 */

const AHORA = new Date("2026-12-15T12:00:00Z");
const SOL: SolicitudRevelacion = { casoId: "c1", reclamoId: "r1", usuarioId: "u1", organizacionId: "o1", ip: "10.0.0.1" };

interface Opciones {
  via?: "AUTO_REPORTE" | "TERCERO";
  verif?: "NO_VERIFICADO" | "VERIFICADO" | "DISPUTADO";
  nivel?: "BASICA" | "VERIFICADA_ALTA" | "NO_VERIFICADA";
  conteo?: number;
}

function montar(o: Opciones = {}) {
  const via = o.via ?? "AUTO_REPORTE";
  const auditoria = { create: vi.fn().mockResolvedValue({}), count: vi.fn().mockResolvedValue(o.conteo ?? 0) };
  const tx = { revelacionContacto: auditoria, $executeRaw: vi.fn().mockResolvedValue(1) };
  const db = {
    reclamo: { findFirst: vi.fn().mockResolvedValue({ id: "r1", organizacionId: "o1" }) },
    caso: {
      findUnique: vi.fn().mockResolvedValue({
        piiPurgadoEn: null,
        baseLicitud: via === "AUTO_REPORTE" ? "CONSENTIMIENTO" : "INTERES_VITAL",
        viaIntake: via,
        estadoVerificacion: o.verif ?? "NO_VERIFICADO",
        contacto: { telefono: "3001112233", direccionExacta: "Calle 1" },
        consentimiento:
          via === "AUTO_REPORTE" ? { otorgadoEn: new Date("2026-12-14T00:00:00Z"), revocadoEn: null, expiraEn: null } : null,
      }),
    },
    organizacion: { findUnique: vi.fn().mockResolvedValue({ nivelVerificacion: o.nivel ?? "BASICA" }) },
    $transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)),
  };
  const relay = { abrirHilo: vi.fn().mockResolvedValue({ ok: true, sesionId: "s1", canal: "WEB", estado: "ABIERTA" }) };
  const servicio = crearServicioRevelacion({
    prisma: db as unknown as PrismaClient,
    relay,
    ahora: AHORA,
    umbralCosecha: 3,
  });
  return { db, tx, auditoria, relay, servicio };
}

describe("revelarContacto — verificación humana", () => {
  it.each(["NO_VERIFICADO", "DISPUTADO"] as const)(
    "TERCERO %s → CASO_NO_VERIFICADO sin auditoría, sin transacción y sin hilo",
    async (verif) => {
      const m = montar({ via: "TERCERO", verif });
      expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "CASO_NO_VERIFICADO" });
      expect(m.db.$transaction).not.toHaveBeenCalled();
      expect(m.auditoria.create).not.toHaveBeenCalled();
      expect(m.relay.abrirHilo).not.toHaveBeenCalled();
    },
  );

  it("TERCERO VERIFICADO funciona (MEDIADO) y audita", async () => {
    const m = montar({ via: "TERCERO", verif: "VERIFICADO" });
    expect(await m.servicio.revelarContacto(SOL)).toMatchObject({ ok: true, tipo: "MEDIADO", relaySessionId: "s1" });
    expect(m.auditoria.create).toHaveBeenCalledTimes(1);
  });

  it("AUTO_REPORTE no necesita verificación", async () => {
    const m = montar({ via: "AUTO_REPORTE", verif: "NO_VERIFICADO" });
    expect(await m.servicio.revelarContacto(SOL)).toMatchObject({ ok: true, tipo: "MEDIADO" });
  });

  it("la compuerta de verificación no tapa a las anteriores: PII purgada sigue ganando", async () => {
    const m = montar({ via: "TERCERO", verif: "NO_VERIFICADO" });
    m.db.caso.findUnique.mockResolvedValue({ piiPurgadoEn: new Date(), viaIntake: "TERCERO", estadoVerificacion: "NO_VERIFICADO" });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "PII_PURGADA" });
  });
});

describe("revelarContacto — transacción, tope y auditoría", () => {
  it("toma el candado del usuario y de la org, en orden estable, antes de contar", async () => {
    const m = montar();
    await m.servicio.revelarContacto(SOL);
    const orden = m.tx.$executeRaw.mock.invocationCallOrder[0];
    expect(m.tx.$executeRaw).toHaveBeenCalledTimes(2);
    expect(orden).toBeLessThan(m.auditoria.count.mock.invocationCallOrder[0]);
    // Las claves van ordenadas ("reveal:o:" < "reveal:u:") para que dos actores que comparten org no se crucen.
    const claves = m.tx.$executeRaw.mock.calls.map((c) => (c as unknown[])[1]);
    expect(claves).toEqual(["reveal:o:o1", "reveal:u:u1"]);
  });

  it("sin org solo toma el candado del usuario", async () => {
    const m = montar();
    m.db.reclamo.findFirst.mockResolvedValue({ id: "r1", organizacionId: null });
    await m.servicio.revelarContacto({ ...SOL, organizacionId: null });
    expect(m.tx.$executeRaw).toHaveBeenCalledTimes(1);
  });

  it("al alcanzar el umbral → LIMITE_COSECHA, sin auditar ni abrir hilo", async () => {
    const m = montar({ conteo: 3 });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "LIMITE_COSECHA" });
    expect(m.auditoria.create).not.toHaveBeenCalled();
    expect(m.relay.abrirHilo).not.toHaveBeenCalled();
  });

  it("con umbral-1 todavía deja pasar (el tope es exacto)", async () => {
    const m = montar({ conteo: 2 });
    expect(await m.servicio.revelarContacto(SOL)).toMatchObject({ ok: true });
  });

  it("cuenta por usuario Y por organización", async () => {
    const m = montar();
    await m.servicio.revelarContacto(SOL);
    const { where } = m.auditoria.count.mock.calls[0][0];
    expect(where.OR).toEqual([{ usuarioId: "u1" }, { organizacionId: "o1" }]);
  });

  it("el hilo se abre con la MISMA transacción (una sola conexión)", async () => {
    const m = montar();
    await m.servicio.revelarContacto(SOL);
    expect(m.relay.abrirHilo).toHaveBeenCalledWith(expect.objectContaining({ cliente: m.tx }));
  });

  it("si el relay rechaza, no se audita (la auditoría no miente)", async () => {
    const m = montar();
    m.relay.abrirHilo.mockResolvedValue({ ok: false, motivo: "RECLAMO_INACTIVO" });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "SIN_RECLAMO_ACTIVO" });
    expect(m.auditoria.create).not.toHaveBeenCalled();
  });

  it("el rechazo CASO_NO_VERIFICADO del relay (carrera) se traduce, no cae al genérico", async () => {
    const m = montar();
    m.relay.abrirHilo.mockResolvedValue({ ok: false, motivo: "CASO_NO_VERIFICADO" });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "CASO_NO_VERIFICADO" });
  });

  it("VERIFICADA_ALTA recibe el contacto DIRECTO, auditado, sin pasar por el relay", async () => {
    const m = montar({ nivel: "VERIFICADA_ALTA" });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({
      ok: true,
      tipo: "DIRECTO",
      telefono: "3001112233",
      direccionExacta: "Calle 1",
    });
    expect(m.auditoria.create).toHaveBeenCalledWith({ data: expect.objectContaining({ tipoRevelacion: "DIRECTO" }) });
    expect(m.relay.abrirHilo).not.toHaveBeenCalled();
  });

  it("una org no aprobada (revocada) no revela nada: NIVEL_INSUFICIENTE antes de la transacción", async () => {
    const m = montar({ nivel: "NO_VERIFICADA" });
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "NIVEL_INSUFICIENTE" });
    expect(m.db.$transaction).not.toHaveBeenCalled();
  });

  it("sin reclamo activo del solicitante → SIN_RECLAMO_ACTIVO", async () => {
    const m = montar();
    m.db.reclamo.findFirst.mockResolvedValue(null);
    expect(await m.servicio.revelarContacto(SOL)).toEqual({ ok: false, motivo: "SIN_RECLAMO_ACTIVO" });
  });
});
