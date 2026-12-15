import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { crearServicioRelay } from "../servicio";
import { casoAptoParaContacto } from "../../privacy/contract";

/**
 * Unit del servicio de relay con un doble de Prisma (sin BD). Lo que se prueba aquí son las
 * COMPUERTAS de decisión (verificación humana, lint de org); el comportamiento contra Postgres
 * (índice parcial, IDOR, cierres) lo cubren los *.integration.test.ts.
 */

const AHORA = new Date("2026-12-15T12:00:00Z");

type Via = "AUTO_REPORTE" | "TERCERO";
type Verif = "NO_VERIFICADO" | "VERIFICADO" | "DISPUTADO";

function reclamoFalso(via: Via, verif: Verif) {
  return {
    id: "rec-1",
    estado: "ACTIVO",
    organizacionId: "org-1",
    organizacion: { nivelVerificacion: "BASICA" },
    item: {
      caso: {
        id: "caso-1",
        piiPurgadoEn: null,
        baseLicitud: via === "AUTO_REPORTE" ? "CONSENTIMIENTO" : "INTERES_VITAL",
        viaIntake: via,
        estadoVerificacion: verif,
        incidente: { esSimulacro: false },
        consentimiento:
          via === "AUTO_REPORTE" ? { otorgadoEn: new Date("2026-12-14T00:00:00Z"), revocadoEn: null, expiraEn: null } : null,
      },
    },
  };
}

function sesionFalsa(via: Via = "AUTO_REPORTE", verif: Verif = "NO_VERIFICADO") {
  const r = reclamoFalso(via, verif);
  return {
    id: "ses-1",
    reclamoId: "rec-1",
    casoId: "caso-1",
    organizacionId: "org-1",
    canal: "WEB",
    estado: "ABIERTA",
    esSimulacro: false,
    expiraEn: new Date("2027-01-10T00:00:00Z"),
    reclamo: { estado: "ACTIVO", organizacionId: "org-1", organizacion: { nivelVerificacion: "BASICA" } },
    caso: {
      piiPurgadoEn: null,
      baseLicitud: r.item.caso.baseLicitud,
      consentimiento: r.item.caso.consentimiento,
    },
  };
}

function dbFalso(opts: { via?: Via; verif?: Verif } = {}) {
  const via = opts.via ?? "TERCERO";
  const verif = opts.verif ?? "NO_VERIFICADO";
  const db = {
    reclamo: { findUnique: vi.fn().mockResolvedValue(reclamoFalso(via, verif)) },
    relaySession: {
      create: vi.fn().mockResolvedValue({ id: "ses-nueva", canal: "WEB", estado: "ABIERTA" }),
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue(sesionFalsa(via, verif)),
    },
    relayMessage: {
      create: vi.fn().mockResolvedValue({ id: "msg-1" }),
      update: vi.fn(),
    },
  };
  return db;
}

const servicio = (db: ReturnType<typeof dbFalso>) =>
  crearServicioRelay({ prisma: db as unknown as PrismaClient, ahora: AHORA });

describe("abrirHilo — verificación humana de reportes de TERCERO", () => {
  it.each<[Verif]>([["NO_VERIFICADO"], ["DISPUTADO"]])(
    "TERCERO %s → CASO_NO_VERIFICADO y NO se crea la sesión",
    async (verif) => {
      const db = dbFalso({ via: "TERCERO", verif });
      const r = await servicio(db).abrirHilo({ reclamoId: "rec-1" });
      expect(r).toEqual({ ok: false, motivo: "CASO_NO_VERIFICADO" });
      expect(db.relaySession.create).not.toHaveBeenCalled();
    },
  );

  it("TERCERO VERIFICADO abre el hilo", async () => {
    const db = dbFalso({ via: "TERCERO", verif: "VERIFICADO" });
    const r = await servicio(db).abrirHilo({ reclamoId: "rec-1" });
    expect(r).toMatchObject({ ok: true, sesionId: "ses-nueva" });
  });

  it.each<[Verif]>([["NO_VERIFICADO"], ["VERIFICADO"], ["DISPUTADO"]])(
    "AUTO_REPORTE %s no se ve afectado (su autorización es el consentimiento)",
    async (verif) => {
      const db = dbFalso({ via: "AUTO_REPORTE", verif });
      expect(await servicio(db).abrirHilo({ reclamoId: "rec-1" })).toMatchObject({ ok: true });
    },
  );

  it("con `cliente` (transacción) usa SOLO esa conexión y reusa la sesión ya abierta", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const tx = dbFalso({ via: "AUTO_REPORTE" });
    tx.relaySession.findFirst.mockResolvedValue({ id: "ses-previa", canal: "WEB", estado: "ABIERTA" });
    const r = await servicio(db).abrirHilo({
      reclamoId: "rec-1",
      cliente: tx as unknown as Parameters<ReturnType<typeof servicio>["abrirHilo"]>[0]["cliente"],
    });
    expect(r).toMatchObject({ ok: true, sesionId: "ses-previa" });
    expect(db.reclamo.findUnique).not.toHaveBeenCalled();
    expect(tx.relaySession.create).not.toHaveBeenCalled();
  });
});

describe("casoAptoParaContacto (fuente única de la compuerta)", () => {
  const verifs: Verif[] = ["NO_VERIFICADO", "VERIFICADO", "DISPUTADO"];
  it("AUTO_REPORTE siempre; TERCERO solo VERIFICADO", () => {
    for (const v of verifs) {
      expect(casoAptoParaContacto({ viaIntake: "AUTO_REPORTE", estadoVerificacion: v })).toBe(true);
      expect(casoAptoParaContacto({ viaIntake: "TERCERO", estadoVerificacion: v })).toBe(v === "VERIFICADO");
    }
  });

  it("falla cerrado ante una vía de ingreso desconocida", () => {
    const futuro = { viaIntake: "OTRA", estadoVerificacion: "NO_VERIFICADO" } as unknown as Parameters<
      typeof casoAptoParaContacto
    >[0];
    expect(casoAptoParaContacto(futuro)).toBe(false);
  });
});

describe("enviarMensajeOrg — lint anti-estafa", () => {
  const usuario = { id: "u-1", rol: "VOLUNTARIO", organizacionId: "org-1" };

  it("bloquea un cobro, devuelve las razones y NO persiste el mensaje", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicio(db).enviarMensajeOrg({
      sesionId: "ses-1",
      usuario,
      cuerpo: "Consigne un anticipo a la Nequi 3001234567",
    });
    expect(r).toEqual({ ok: false, motivo: "MENSAJE_BLOQUEADO", razones: ["DATOS_DE_PAGO", "VERBO_DE_COBRO"] });
    expect(db.relayMessage.create).not.toHaveBeenCalled();
  });

  it("deja pasar un mensaje legítimo", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicio(db).enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo: "Vamos en camino con agua." });
    expect(r).toEqual({ ok: true, mensajeId: "msg-1" });
  });

  it("un no-dueño recibe NO_AUTORIZADO aunque su mensaje sea de estafa (el lint no es oráculo)", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicio(db).enviarMensajeOrg({
      sesionId: "ses-1",
      usuario: { id: "u-x", rol: "VOLUNTARIO", organizacionId: "org-ajena" },
      cuerpo: "pague ya a www.estafa.com",
    });
    expect(r).toEqual({ ok: false, motivo: "NO_AUTORIZADO" });
  });

  it("la víctima puede escribir lo que quiera: el lint es solo para la org", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicio(db).enviarMensajeVictima({
      casoId: "caso-1",
      sesionId: "ses-1",
      cuerpo: "Mi Nequi es 3001234567, no tengo cómo pagar el transporte",
    });
    expect(r).toEqual({ ok: true, mensajeId: "msg-1" });
  });

  it("respeta una allowlist propia inyectada", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const s = crearServicioRelay({
      prisma: db as unknown as PrismaClient,
      ahora: AHORA,
      dominiosPermitidos: ["cruzroja.org.co"],
    });
    const r = await s.enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo: "Ubicación: https://cruzroja.org.co/sede" });
    expect(r.ok).toBe(true);
  });
});
