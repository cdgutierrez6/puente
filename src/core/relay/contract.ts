import type { CanalReporte, RelayEstado, RelayEmisor, RelayEntrega } from "../domain/enums";

/**
 * CONTRATO del módulo core/relay — el relay MEDIADO (el "último metro").
 *
 * Separa la CONVERSACIÓN (persistida, auditada, fuente única) del TRANSPORTE (por canal, detrás
 * del puerto CanalRelay). La org NUNCA ve el teléfono crudo: el core sólo mueve texto libre; el
 * número real sólo lo lee el adaptador EXTERNO (WhatsApp/SMS), jamás el core ni la sesión/mensaje.
 *
 * Reglas duras (ver diseño / threat-model):
 *  - Sólo con un Reclamo ACTIVO + org aprobada + consentimiento vigente + PII no purgada (fail-closed,
 *    RECALCULADO en cada request; nunca se confía en session.estado).
 *  - SIMULACRO nunca entrega por un canal EXTERNO (do-no-harm).
 *  - Todo mensaje se persiste (audita) antes de intentar entregarlo.
 */

// ── Puerto de TRANSPORTE ──────────────────────────────────────────────────────
export interface MensajeRelaySaliente {
  sesionId: string;
  canal: CanalReporte;
  cuerpo: string;
  destino: "VICTIMA" | "ORG";
}

export interface ResultadoEntrega {
  estado: RelayEntrega;
  externalId?: string | null;
}

/**
 * Un canal de entrega. WEB: `esExterno=false`, `entregar` es no-op (el destinatario LEE por pull).
 * WHATSAPP/SMS: `esExterno=true`, alcanzan un número real (que la org nunca ve) → sujetos al
 * hard-block de SIMULACRO.
 */
export interface CanalRelay {
  readonly canal: CanalReporte;
  readonly esExterno: boolean;
  entregar(msg: MensajeRelaySaliente): Promise<ResultadoEntrega>;
}

/** Registro de canales disponibles. Un canal ausente ⇒ "no configurado" (p.ej. WhatsApp tras flag apagado). */
export type RegistroCanales = Partial<Record<CanalReporte, CanalRelay>>;

// ── Resultados ────────────────────────────────────────────────────────────────
export type MotivoRelay =
  | "RECLAMO_INACTIVO"
  | "ORG_NO_APROBADA"
  | "PII_PURGADA"
  | "CONSENTIMIENTO_RETIRADO"
  | "SESION_EXPIRADA"
  | "SIN_SESION"
  | "NO_AUTORIZADO"
  | "CUERPO_INVALIDO";

export interface HiloAbierto {
  ok: true;
  sesionId: string;
  canal: CanalReporte;
  estado: RelayEstado;
}

export interface MensajeRelay {
  id: string;
  emisor: RelayEmisor;
  cuerpo: string;
  estadoEntrega: RelayEntrega;
  creadoEn: Date;
}

export type Rechazo = { ok: false; motivo: MotivoRelay };

/** Cabecera de un hilo para la vista de la víctima (varias necesidades → varios hilos por caso). */
export interface HiloVictima {
  sesionId: string;
  estado: RelayEstado;
  organizacion: string | null;
  mensajes: MensajeRelay[];
}

export const CUERPO_MAX = 2000;

export interface ServicioRelay {
  /** Abre (o reusa, idempotente) el hilo MEDIADO de un reclamo. Recalcula vigencia fail-closed. */
  abrirHilo(input: { reclamoId: string; ahora?: Date }): Promise<HiloAbierto | Rechazo>;
  /** La org (dueña del reclamo, aprobada) envía un mensaje a la víctima. */
  enviarMensajeOrg(input: {
    sesionId: string;
    usuario: { id: string; rol: string; organizacionId: string | null };
    cuerpo: string;
    ahora?: Date;
  }): Promise<{ ok: true; mensajeId: string } | Rechazo>;
  /** La víctima (autenticada por su token de seguimiento → casoId) responde en un hilo de su caso. */
  enviarMensajeVictima(input: {
    casoId: string;
    sesionId: string;
    cuerpo: string;
    ahora?: Date;
  }): Promise<{ ok: true; mensajeId: string } | Rechazo>;
  /** Mensajes de un hilo, para la org (gate ownership). */
  listarMensajesOrg(input: {
    sesionId: string;
    usuario: { id: string; rol: string; organizacionId: string | null };
  }): Promise<{ ok: true; mensajes: MensajeRelay[] } | Rechazo>;
  /** Todos los hilos del caso de la víctima (autenticada por casoId). */
  listarHilosVictima(input: { casoId: string }): Promise<HiloVictima[]>;
  /** Cierra un hilo (idempotente). El cierre transaccional por reclamo vive en core/relay/cierre.ts. */
  cerrarHilo(sesionId: string, motivo: string): Promise<void>;
}
