import type { PrismaClient, NivelVerificacionOrg } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { cerrarSesionesDeOrg } from "../relay/cierre";

/**
 * Vetting de organizaciones (lo hace un coordinador/admin). Una org self-registrada nace
 * NO_VERIFICADA y no puede operar; aprobarla le da nivel (BASICA = contacto mediado; VERIFICADA_ALTA
 * = contacto directo). Revocar la devuelve a NO_VERIFICADA.
 */
interface Ctx {
  prisma?: PrismaClient;
  ahora?: Date;
  /**
   * Quién ejecuta la acción. Opcional por compatibilidad con los llamadores previos: sin él la
   * decisión se aplica igual pero queda SIN autor (aprobadoPorId/revocadoPorId = null). Los
   * llamadores nuevos (panel) deben pasarlo: es lo que permite responder "quién aprobó a esta org".
   */
  actorId?: string;
}

export type MotivoAprobacionRechazada = "ACTOR_NO_ENCONTRADO" | "AUTO_APROBACION";

/** La aprobación se rechazó por una regla de separación de funciones, no por un fallo técnico. */
export class AprobacionError extends Error {
  constructor(
    readonly motivo: MotivoAprobacionRechazada,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "AprobacionError";
  }
}

export type NivelAprobado = Extract<NivelVerificacionOrg, "BASICA" | "VERIFICADA_ALTA">;

/**
 * FUENTE ÚNICA de "qué niveles operan" (reclamar, matching, ver contacto). ALLOWLIST, no denylist:
 * se enumeran los niveles que SÍ operan, para que falle CERRADO ante una extensión futura del enum
 * (p.ej. SUSPENDIDA/EN_REVISION NO entrarían por omisión). Tanto `orgAprobada` como el filtro Prisma
 * del matching (core/matching/sugerencias) se derivan de esta constante; un test lo verifica.
 */
export const NIVELES_OPERAN = ["BASICA", "VERIFICADA_ALTA"] as const satisfies readonly NivelVerificacionOrg[];

/** Una org sólo puede operar (reclamar, ver contacto) si su nivel está en la allowlist. */
export const orgAprobada = (nivel: NivelVerificacionOrg): boolean =>
  (NIVELES_OPERAN as readonly NivelVerificacionOrg[]).includes(nivel);

export async function aprobarOrganizacion(
  organizacionId: string,
  nivel: NivelAprobado,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  if (ctx.actorId) await exigirAprobadorAjeno(db, ctx.actorId, organizacionId);
  await db.organizacion.update({
    where: { id: organizacionId },
    data: {
      nivelVerificacion: nivel,
      aprobadoPorId: ctx.actorId ?? null,
      aprobadoEn: ahora,
    },
  });
}

/**
 * Separación de funciones: quien aprueba a una org no puede ser miembro de ella. Si no, una cuenta
 * de una org recién registrada con rol de coordinador se aprobaría a sí misma y obtendría acceso a
 * contacto de víctimas. Falla CERRADO ante un actor inexistente (id manipulado o usuario borrado).
 */
async function exigirAprobadorAjeno(db: PrismaClient, actorId: string, organizacionId: string): Promise<void> {
  const actor = await db.user.findUnique({ where: { id: actorId }, select: { organizacionId: true } });
  if (!actor) throw new AprobacionError("ACTOR_NO_ENCONTRADO", "El usuario que aprueba no existe.");
  if (actor.organizacionId === organizacionId) {
    throw new AprobacionError("AUTO_APROBACION", "Una organización no puede aprobarse a sí misma.");
  }
}

/**
 * Revoca una org: la devuelve a NO_VERIFICADA y —en la MISMA transacción— libera sus reclamos
 * ACTIVOS (el item vuelve al pool). Así la revocación tiene EFECTO OPERATIVO inmediato en TODAS
 * las acciones (reclamar/liberar/completar/reveal), no sólo en el gate de nuevos reclamos: una
 * org revocada no puede seguir avanzando ni revelando contacto sobre trabajo previo.
 */
export async function revocarOrganizacion(organizacionId: string, ctx: Ctx = {}): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  await db.$transaction(async (tx) => {
    await tx.organizacion.update({
      where: { id: organizacionId },
      data: {
        nivelVerificacion: "NO_VERIFICADA",
        revocadoPorId: ctx.actorId ?? null,
        revocadoEn: ahora,
      },
    });
    // Cierra sus hilos de relay abiertos (además de liberar sus reclamos, abajo).
    await cerrarSesionesDeOrg(tx, organizacionId, "organización revocada", ahora);
    const activos = await tx.reclamo.findMany({
      where: { organizacionId, estado: "ACTIVO" },
      select: { itemId: true },
    });
    if (activos.length === 0) return;
    await tx.reclamo.updateMany({
      where: { organizacionId, estado: "ACTIVO" },
      data: { estado: "LIBERADO", liberadoEn: ahora, notasLiberacion: "organización revocada" },
    });
    // Los items que estaban en manos de la org revocada vuelven al pool para reasignación.
    await tx.itemDeAyuda.updateMany({
      where: { id: { in: activos.map((a) => a.itemId) }, estado: { in: ["ASIGNADO", "EN_PROGRESO"] } },
      data: { estado: "NUEVO" },
    });
  });
}

export interface OrgListada {
  id: string;
  nombre: string;
  contactoEmail: string | null;
  nivel: NivelVerificacionOrg;
  categorias: string[];
  zonaCobertura: string[];
  descripcion: string | null;
  miembros: number;
  creadaEn: Date;
}

/** Lista las organizaciones con su oferta y nº de miembros, para el panel de aprobación. */
export async function listarOrganizaciones(ctx: Ctx = {}): Promise<OrgListada[]> {
  const db = ctx.prisma ?? prismaDefault;
  const orgs = await db.organizacion.findMany({
    orderBy: [{ nivelVerificacion: "asc" }, { creadaEn: "desc" }],
    include: {
      ofertas: { orderBy: { creadaEn: "desc" }, take: 1 },
      _count: { select: { miembros: true } },
    },
  });

  return orgs.map((o) => ({
    id: o.id,
    nombre: o.nombre,
    contactoEmail: o.contactoEmail,
    nivel: o.nivelVerificacion,
    categorias: o.ofertas[0]?.categorias ?? [],
    zonaCobertura: o.ofertas[0]?.zonaCodMpio ?? o.zonaCoberturaCodMpio,
    descripcion: o.ofertas[0]?.descripcion ?? null,
    miembros: o._count.miembros,
    creadaEn: o.creadaEn,
  }));
}
