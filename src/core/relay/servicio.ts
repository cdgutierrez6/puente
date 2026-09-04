import {
  Prisma,
  type PrismaClient,
  type RelayEmisor,
  type CanalReporte,
  type RelayEstado,
  type EstadoReclamo,
  type NivelVerificacionOrg,
  type BaseLicitud,
  type Rol,
} from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { esPrivilegiado as rolEsPrivilegiado } from "../organizaciones/permisos";
import { baseAutorizaPii } from "../privacy/consentimiento";
import { evaluarVigencia, type ContextoVigencia } from "./vigencia";
import {
  CUERPO_MAX,
  type ServicioRelay,
  type RegistroCanales,
  type Rechazo,
  type HiloAbierto,
  type MensajeRelay,
  type HiloVictima,
} from "./contract";

/**
 * Servicio del relay MEDIADO (core puro con deps inyectadas, como crearServicioRevelacion).
 * La CONVERSACIÓN es la fuente de verdad (RelaySession + RelayMessage); el TRANSPORTE va por el
 * puerto CanalRelay. Persistir SIEMPRE antes de entregar (audit-first). Vigencia RECALCULADA
 * fail-closed en cada operación.
 */

const DIAS_TTL_DEFECTO = 30;
const DIA_MS = 86_400_000;

interface Deps {
  prisma?: PrismaClient;
  canales?: RegistroCanales;
  ahora?: Date;
  /** Tope de vida de una sesión en días (cap adicional al consentimiento). */
  ttlDias?: number;
}

/** Valida y normaliza el cuerpo de un mensaje. */
function normalizarCuerpo(cuerpo: string): string | null {
  const c = cuerpo?.trim() ?? "";
  if (c.length === 0 || c.length > CUERPO_MAX) return null;
  return c;
}

export function crearServicioRelay(deps: Deps = {}): ServicioRelay {
  const db = deps.prisma ?? prismaDefault;
  const canales = deps.canales ?? {};
  const ttlDias = deps.ttlDias ?? DIAS_TTL_DEFECTO;

  /**
   * Entrega un mensaje por el canal de la sesión. WEB (o canal sin adaptador) = ENTREGADO por pull.
   * SIMULACRO ∧ canal externo ⇒ do-no-harm: NO se llama al proveedor (FALLIDO).
   */
  async function entregar(
    session: { id: string; canal: CanalReporte; esSimulacro: boolean },
    destino: "VICTIMA" | "ORG",
    cuerpo: string,
    mensajeId: string,
  ): Promise<void> {
    const adapter = canales[session.canal];
    if (!adapter || !adapter.esExterno) return; // WEB/pull: el mensaje persistido YA está disponible (ENTREGADO).
    if (session.esSimulacro) {
      await db.relayMessage.update({ where: { id: mensajeId }, data: { estadoEntrega: "FALLIDO" } });
      console.warn(`[relay] SIMULACRO: entrega externa bloqueada (canal=${session.canal}, sesion=${session.id})`);
      return;
    }
    try {
      const r = await adapter.entregar({ sesionId: session.id, canal: session.canal, cuerpo, destino });
      await db.relayMessage.update({
        where: { id: mensajeId },
        data: { estadoEntrega: r.estado, externalId: r.externalId ?? null },
      });
    } catch (err) {
      await db.relayMessage.update({ where: { id: mensajeId }, data: { estadoEntrega: "FALLIDO" } });
      console.error(`[relay] fallo de entrega (canal=${session.canal}):`, err instanceof Error ? err.message : "desconocido");
    }
  }

  /** Persiste un mensaje (audit-first) e intenta entregarlo. Devuelve el id. */
  async function persistirYEntregar(
    session: { id: string; canal: CanalReporte; esSimulacro: boolean },
    emisor: RelayEmisor,
    emisorUsuarioId: string | null,
    destino: "VICTIMA" | "ORG",
    cuerpo: string,
  ): Promise<string> {
    const adapter = canales[session.canal];
    const estadoInicial = adapter?.esExterno ? "PENDIENTE" : "ENTREGADO";
    const msg = await db.relayMessage.create({
      data: { sessionId: session.id, emisor, emisorUsuarioId, cuerpo, estadoEntrega: estadoInicial },
      select: { id: true },
    });
    await entregar(session, destino, cuerpo, msg.id);
    return msg.id;
  }

  return {
    async abrirHilo({ reclamoId, ahora: ahoraIn }): Promise<HiloAbierto | Rechazo> {
      const ahora = ahoraIn ?? deps.ahora ?? new Date();
      const reclamo = await db.reclamo.findUnique({
        where: { id: reclamoId },
        select: {
          id: true,
          estado: true,
          organizacionId: true,
          organizacion: { select: { nivelVerificacion: true } },
          item: {
            select: {
              caso: {
                select: {
                  id: true,
                  piiPurgadoEn: true,
                  baseLicitud: true,
                  incidente: { select: { esSimulacro: true } },
                  consentimiento: { select: { otorgadoEn: true, revocadoEn: true, expiraEn: true } },
                },
              },
            },
          },
        },
      });
      if (!reclamo) return { ok: false, motivo: "SIN_SESION" };
      const caso = reclamo.item.caso;

      const ctx: ContextoVigencia = {
        reclamoEstado: reclamo.estado,
        orgNivel: reclamo.organizacion?.nivelVerificacion ?? null,
        esPrivilegiado: reclamo.organizacionId == null, // un reclamo sin org lo creó un actor privilegiado
        piiPurgadoEn: caso.piiPurgadoEn,
        base: caso.baseLicitud,
        consent: caso.consentimiento,
        sessionExpiraEn: null,
      };
      const v = evaluarVigencia(ctx, ahora);
      if (!v.vigente) return { ok: false, motivo: v.motivo };

      // Tope de vida de la sesión: min(ahora + TTL, consentimiento.expiraEn).
      const topeTtl = new Date(ahora.getTime() + ttlDias * DIA_MS);
      const expiraEn =
        caso.consentimiento?.expiraEn && caso.consentimiento.expiraEn < topeTtl
          ? caso.consentimiento.expiraEn
          : topeTtl;

      try {
        const sesion = await db.relaySession.create({
          data: {
            reclamoId: reclamo.id,
            casoId: caso.id,
            organizacionId: reclamo.organizacionId,
            canal: "WEB",
            estado: "ABIERTA",
            esSimulacro: caso.incidente.esSimulacro,
            expiraEn,
          },
          select: { id: true, canal: true, estado: true },
        });
        return { ok: true, sesionId: sesion.id, canal: sesion.canal, estado: sesion.estado };
      } catch (err) {
        // El índice único parcial (uniq_relay_abierta) rechaza una 2ª sesión ABIERTA concurrente:
        // ya hay un hilo abierto para este reclamo → reusarlo (idempotente).
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          const existente = await db.relaySession.findFirst({
            where: { reclamoId: reclamo.id, estado: "ABIERTA" },
            select: { id: true, canal: true, estado: true },
          });
          if (existente) return { ok: true, sesionId: existente.id, canal: existente.canal, estado: existente.estado };
        }
        throw err;
      }
    },

    async enviarMensajeOrg({ sesionId, usuario, cuerpo, ahora: ahoraIn }) {
      const ahora = ahoraIn ?? deps.ahora ?? new Date();
      const cuerpoOk = normalizarCuerpo(cuerpo);
      if (!cuerpoOk) return { ok: false, motivo: "CUERPO_INVALIDO" };

      const session = await cargarSesion(db, sesionId);
      if (!session) return { ok: false, motivo: "SIN_SESION" };

      // Ownership: el emisor debe ser la org dueña del hilo (o un rol privilegiado).
      const esDueno =
        session.organizacionId != null && usuario.organizacionId === session.organizacionId;
      if (!rolEsPrivilegiado(usuario.rol as Rol) && !esDueno) {
        return { ok: false, motivo: "NO_AUTORIZADO" };
      }

      const v = evaluarVigencia(ctxDeSesion(session), ahora);
      if (!v.vigente) return { ok: false, motivo: v.motivo };

      const mensajeId = await persistirYEntregar(session, "ORG", usuario.id, "VICTIMA", cuerpoOk);
      return { ok: true, mensajeId };
    },

    async enviarMensajeVictima({ casoId, sesionId, cuerpo, ahora: ahoraIn }) {
      const ahora = ahoraIn ?? deps.ahora ?? new Date();
      const cuerpoOk = normalizarCuerpo(cuerpo);
      if (!cuerpoOk) return { ok: false, motivo: "CUERPO_INVALIDO" };

      const session = await cargarSesion(db, sesionId);
      if (!session) return { ok: false, motivo: "SIN_SESION" };
      // La víctima ya fue autenticada por su token de seguimiento → casoId. El hilo debe ser de SU caso.
      if (session.casoId !== casoId) return { ok: false, motivo: "NO_AUTORIZADO" };

      const v = evaluarVigencia(ctxDeSesion(session), ahora);
      if (!v.vigente) return { ok: false, motivo: v.motivo };

      const mensajeId = await persistirYEntregar(session, "VICTIMA", null, "ORG", cuerpoOk);
      return { ok: true, mensajeId };
    },

    async listarMensajesOrg({ sesionId, usuario }) {
      const session = await cargarSesion(db, sesionId);
      if (!session) return { ok: false, motivo: "SIN_SESION" };
      const esDueno =
        session.organizacionId != null && usuario.organizacionId === session.organizacionId;
      if (!rolEsPrivilegiado(usuario.rol as Rol) && !esDueno) {
        return { ok: false, motivo: "NO_AUTORIZADO" };
      }
      // Falla CERRADO también en LECTURA (no solo en escritura): una org REVOCADA, un reclamo cerrado
      // o un consentimiento expirado ya NO deben poder leer el historial de PII (texto libre).
      const v = evaluarVigencia(ctxDeSesion(session), deps.ahora ?? new Date());
      if (!v.vigente) return { ok: false, motivo: v.motivo };
      const mensajes = await mensajesDe(db, sesionId);
      return { ok: true, mensajes };
    },

    async listarHilosVictima({ casoId }): Promise<HiloVictima[]> {
      // Gate de PII en el CORE (fuente única), no en la página: si la PII se purgó o el consentimiento
      // ya no autoriza el tratamiento, no se listan hilos. (La víctima lee su propia data; por eso no
      // se gatea por estado del reclamo/aprobación de la org — sí puede ver el historial de un hilo cerrado.)
      const ahora = deps.ahora ?? new Date();
      const caso = await db.caso.findUnique({
        where: { id: casoId },
        select: {
          piiPurgadoEn: true,
          baseLicitud: true,
          consentimiento: { select: { otorgadoEn: true, revocadoEn: true, expiraEn: true } },
        },
      });
      if (!caso || caso.piiPurgadoEn || !baseAutorizaPii(caso.baseLicitud, caso.consentimiento, ahora)) {
        return [];
      }

      const sesiones = await db.relaySession.findMany({
        where: { casoId },
        orderBy: { creadaEn: "asc" },
        select: {
          id: true,
          estado: true,
          organizacion: { select: { nombre: true } },
        },
      });
      const out: HiloVictima[] = [];
      for (const s of sesiones) {
        out.push({
          sesionId: s.id,
          estado: s.estado,
          organizacion: s.organizacion?.nombre ?? null,
          mensajes: await mensajesDe(db, s.id),
        });
      }
      return out;
    },

    async cerrarHilo(sesionId, motivo) {
      const ahora = deps.ahora ?? new Date();
      await db.relaySession.updateMany({
        where: { id: sesionId, estado: "ABIERTA" },
        data: { estado: "CERRADA", cerradaEn: ahora, motivoCierre: motivo },
      });
    },
  };
}

// ── Helpers de carga (fuera del closure para no recrearlos) ───────────────────

type SesionCargada = {
  id: string;
  reclamoId: string;
  casoId: string;
  organizacionId: string | null;
  canal: CanalReporte;
  estado: RelayEstado;
  esSimulacro: boolean;
  expiraEn: Date;
  reclamo: {
    estado: EstadoReclamo;
    organizacionId: string | null;
    organizacion: { nivelVerificacion: NivelVerificacionOrg } | null;
  };
  caso: {
    piiPurgadoEn: Date | null;
    baseLicitud: BaseLicitud;
    consentimiento: { otorgadoEn: Date | null; revocadoEn: Date | null; expiraEn: Date | null } | null;
  };
};

async function cargarSesion(db: PrismaClient, sesionId: string): Promise<SesionCargada | null> {
  return db.relaySession.findUnique({
    where: { id: sesionId },
    select: {
      id: true,
      reclamoId: true,
      casoId: true,
      organizacionId: true,
      canal: true,
      estado: true,
      esSimulacro: true,
      expiraEn: true,
      reclamo: {
        select: {
          estado: true,
          organizacionId: true,
          organizacion: { select: { nivelVerificacion: true } },
        },
      },
      caso: {
        select: {
          piiPurgadoEn: true,
          baseLicitud: true,
          consentimiento: { select: { otorgadoEn: true, revocadoEn: true, expiraEn: true } },
        },
      },
    },
  });
}

function ctxDeSesion(s: SesionCargada): ContextoVigencia {
  return {
    reclamoEstado: s.reclamo.estado,
    orgNivel: s.reclamo.organizacion?.nivelVerificacion ?? null,
    esPrivilegiado: s.reclamo.organizacionId == null,
    piiPurgadoEn: s.caso.piiPurgadoEn,
    base: s.caso.baseLicitud,
    consent: s.caso.consentimiento,
    sessionExpiraEn: s.expiraEn,
  };
}

async function mensajesDe(db: PrismaClient, sesionId: string): Promise<MensajeRelay[]> {
  const filas = await db.relayMessage.findMany({
    where: { sessionId: sesionId },
    orderBy: { creadoEn: "asc" },
    select: { id: true, emisor: true, cuerpo: true, estadoEntrega: true, creadoEn: true },
  });
  return filas.map((m) => ({
    id: m.id,
    emisor: m.emisor,
    cuerpo: m.cuerpo,
    estadoEntrega: m.estadoEntrega,
    creadoEn: m.creadoEn,
  }));
}

/**
 * Singleton CANAL-AGNÓSTICO (sin adaptadores). Úsalo SOLO para operaciones que no ENTREGAN por un
 * canal externo: abrirHilo / listar / cerrar (p.ej. reveal.ts, que solo abre el hilo). Para enviar
 * mensajes usa el servicio CABLEADO con los canales en `@/lib/relay` (index.ts) — allí vive la
 * configuración de transporte. Un mensaje enviado por este singleton no se entregaría por WhatsApp.
 */
export const servicioRelay: ServicioRelay = crearServicioRelay();
