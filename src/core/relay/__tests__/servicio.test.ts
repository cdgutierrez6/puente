import { RESPUESTAS_ORG_FICTICIAS, RESPUESTAS_VISITANTE_FICTICIAS } from "../../demo/respuestas-ficticias";
import { describe, it, expect, vi } from "vitest";
import type { PrismaClient } from "@prisma/client";
import { crearServicioRelay } from "../servicio";
import { casoAptoParaContacto } from "../../privacy/contract";
import { ID_CASO_EJEMPLO, IDS_MENSAJES_CASO_EJEMPLO } from "../../demo/constantes";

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
  crearServicioRelay({ prisma: db as unknown as PrismaClient, ahora: AHORA, modo: "piloto" });

/** Mismo servicio en MODO DEMO: aquí vive la guarda anti-PII del texto libre. */
const servicioDemo = (db: ReturnType<typeof dbFalso>) =>
  crearServicioRelay({ prisma: db as unknown as PrismaClient, ahora: AHORA, modo: "demo" });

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

describe("relay en MODO DEMO — guarda anti-PII en ambos sentidos", () => {
  const usuario = { id: "u-1", rol: "VOLUNTARIO", organizacionId: "org-1" };
  const CON_PII = [
    ["teléfono", "llámeme al 300 123 4567"],
    ["cédula", "mi cédula es 1.234.567.890"],
    ["correo", "escríbame a ana@gov.co"],
    ["dirección", "estamos en la calle 12 con 5"],
  ] as const;

  it.each(CON_PII)("la víctima con %s → DATOS_PERSONALES_EN_DEMO y NO se persiste", async (_n, cuerpo) => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicioDemo(db).enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo });
    expect(r).toEqual({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO" });
    expect(db.relayMessage.create).not.toHaveBeenCalled();
  });

  it.each(CON_PII)("la org con %s → DATOS_PERSONALES_EN_DEMO y NO se persiste", async (_n, cuerpo) => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicioDemo(db).enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo });
    expect(r).toEqual({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO" });
    expect(db.relayMessage.create).not.toHaveBeenCalled();
  });

  it("sin `modo` inyectado el servicio asume DEMO (falla cerrado) y acepta un proveedor de modo", async () => {
    const cuerpo = "llámeme al 300 123 4567";
    const dbA = dbFalso({ via: "AUTO_REPORTE" });
    const sinModo = crearServicioRelay({ prisma: dbA as unknown as PrismaClient, ahora: AHORA });
    expect(await sinModo.enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo })).toEqual({ ok: false, motivo: "DATOS_PERSONALES_EN_DEMO" });
    expect(dbA.relayMessage.create).not.toHaveBeenCalled();

    // El composition root pasa una función (modoActual) para leer PUENTE_MODO en cada llamada.
    const dbB = dbFalso({ via: "AUTO_REPORTE" });
    const conProveedor = crearServicioRelay({ prisma: dbB as unknown as PrismaClient, ahora: AHORA, modo: () => "piloto" });
    expect(await conProveedor.enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo })).toEqual({ ok: true, mensajeId: "msg-1" });
  });

  it("un texto libre sin datos personales tampoco se guarda, en ninguno de los dos sentidos", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const rechazo = { ok: false, motivo: "SOLO_RESPUESTAS_DE_PRUEBA" };
    expect(await servicioDemo(db).enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo: "Soy Marta Rios y tengo VIH" })).toEqual(rechazo);
    expect(await servicioDemo(db).enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo: "Vamos en camino con agua." })).toEqual(rechazo);
    expect(db.relayMessage.create).not.toHaveBeenCalled();
  });

  it("las frases fijas pasan en ambos sentidos", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const [deLaOrg, deLaPersona] = [RESPUESTAS_ORG_FICTICIAS[0].cuerpo, RESPUESTAS_VISITANTE_FICTICIAS[0].cuerpo];
    expect(await servicioDemo(db).enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo: deLaPersona })).toEqual({ ok: true, mensajeId: "msg-1" });
    expect(await servicioDemo(db).enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo: deLaOrg })).toEqual({ ok: true, mensajeId: "msg-1" });
  });

  it("no es oráculo: un no-dueño con PII recibe NO_AUTORIZADO, no el motivo de la guarda", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicioDemo(db).enviarMensajeOrg({
      sesionId: "ses-1",
      usuario: { id: "u-x", rol: "VOLUNTARIO", organizacionId: "org-ajena" },
      cuerpo: "llame al 3001234567",
    });
    expect(r).toEqual({ ok: false, motivo: "NO_AUTORIZADO" });
  });

  it("FUERA de demo (piloto) la misma víctima sí puede compartir su contacto: es su dato y su canal", async () => {
    const db = dbFalso({ via: "AUTO_REPORTE" });
    const r = await servicio(db).enviarMensajeVictima({ casoId: "caso-1", sesionId: "ses-1", cuerpo: "llámeme al 3001234567" });
    expect(r.ok).toBe(true);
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
      modo: "piloto",
      dominiosPermitidos: ["cruzroja.org.co"],
    });
    const r = await s.enviarMensajeOrg({ sesionId: "ses-1", usuario, cuerpo: "Ubicación: https://cruzroja.org.co/sede" });
    expect(r.ok).toBe(true);
  });
});

describe("listarHilosVictima — soloSembrados (enlace de solo lectura del ejemplo)", () => {
  const [SEMBRADO] = IDS_MENSAJES_CASO_EJEMPLO;
  const fila = (id: string) => ({ id, emisor: "ORG", cuerpo: id, creadoEn: AHORA, estadoEntrega: "ENTREGADO" });

  async function idsPublicados(soloSembrados?: boolean) {
    const db = {
      caso: {
        findUnique: vi.fn().mockResolvedValue({
          piiPurgadoEn: null,
          baseLicitud: "INTERES_VITAL",
          consentimiento: null,
        }),
      },
      relaySession: { findMany: vi.fn().mockResolvedValue([{ id: "ses-1", estado: "ABIERTA", organizacion: null }]) },
      relayMessage: { findMany: vi.fn().mockResolvedValue([fila(SEMBRADO), fila("escrito-por-un-visitante")]) },
    };
    const [hilo] = await crearServicioRelay({ prisma: db as unknown as PrismaClient, ahora: AHORA, modo: "demo" })
      .listarHilosVictima({ casoId: ID_CASO_EJEMPLO, soloSembrados });
    return hilo.mensajes.map((m) => m.id);
  }

  it("oculta lo que un visitante escribió", async () => {
    expect(await idsPublicados(true)).toEqual([SEMBRADO]);
  });

  it("sin pedirlo (el enlace original del recorrido y todo caso real) muestra la conversación completa", async () => {
    expect(await idsPublicados()).toEqual([SEMBRADO, "escrito-por-un-visitante"]);
  });
});
