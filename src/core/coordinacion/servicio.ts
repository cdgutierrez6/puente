import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";

/**
 * Servicio de coordinación: reclamar / liberar / completar items y verificar casos.
 * El "reclamo" es el match — ONLINE-ONLY contra el servidor autoritativo, con 1 activo por
 * item garantizado por el índice único parcial `uniq_reclamo_activo` (no dos despachos).
 */

export type CodigoCoordinacion =
  | "ITEM_NO_ENCONTRADO"
  | "YA_RECLAMADO"
  | "RECLAMO_NO_ENCONTRADO"
  | "CASO_NO_ENCONTRADO";

export class CoordinacionError extends Error {
  constructor(public readonly codigo: CodigoCoordinacion, mensaje: string) {
    super(mensaje);
    this.name = "CoordinacionError";
  }
}

interface Ctx {
  prisma?: PrismaClient;
  ahora?: Date;
}

function esViolacionUnica(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export interface ReclamarInput {
  itemId: string;
  reclamantePor: "ORGANIZACION" | "VOLUNTARIO";
  organizacionId?: string | null;
  usuarioId?: string | null;
}

/** Reclama un item: crea el Reclamo ACTIVO y marca el item ASIGNADO, atómico. */
export async function reclamarItem(input: ReclamarInput, ctx: Ctx = {}): Promise<{ reclamoId: string }> {
  const db = ctx.prisma ?? prismaDefault;
  const item = await db.itemDeAyuda.findUnique({ where: { id: input.itemId }, select: { id: true } });
  if (!item) throw new CoordinacionError("ITEM_NO_ENCONTRADO", "El item no existe.");

  try {
    const reclamoId = await db.$transaction(async (tx) => {
      const reclamo = await tx.reclamo.create({
        data: {
          itemId: input.itemId,
          reclamantePor: input.reclamantePor,
          organizacionId: input.organizacionId ?? null,
          usuarioId: input.usuarioId ?? null,
          estado: "ACTIVO",
        },
        select: { id: true },
      });
      await tx.itemDeAyuda.update({ where: { id: input.itemId }, data: { estado: "ASIGNADO" } });
      return reclamo.id;
    });
    return { reclamoId };
  } catch (err) {
    // El índice único parcial rechaza un 2º reclamo ACTIVO → ya lo tomó otra org.
    if (esViolacionUnica(err)) {
      throw new CoordinacionError("YA_RECLAMADO", "Otro equipo ya reclamó este item.");
    }
    throw err;
  }
}

/** Libera un reclamo activo de vuelta al pool (con notas) → nada queda huérfano. */
export async function liberarItem(
  reclamoId: string,
  notas: string | null,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const reclamo = await db.reclamo.findFirst({
    where: { id: reclamoId, estado: "ACTIVO" },
    select: { id: true, itemId: true },
  });
  if (!reclamo) throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No hay un reclamo activo.");

  await db.$transaction(async (tx) => {
    await tx.reclamo.update({
      where: { id: reclamo.id },
      data: { estado: "LIBERADO", liberadoEn: ahora, notasLiberacion: notas },
    });
    await tx.itemDeAyuda.update({ where: { id: reclamo.itemId }, data: { estado: "NUEVO" } });
  });
}

/** Marca un reclamo como completado y su item como resuelto. */
export async function completarItem(reclamoId: string, ctx: Ctx = {}): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const reclamo = await db.reclamo.findFirst({
    where: { id: reclamoId, estado: "ACTIVO" },
    select: { id: true, itemId: true },
  });
  if (!reclamo) throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No hay un reclamo activo.");

  await db.$transaction(async (tx) => {
    await tx.reclamo.update({
      where: { id: reclamo.id },
      data: { estado: "COMPLETADO", completadoEn: ahora },
    });
    await tx.itemDeAyuda.update({ where: { id: reclamo.itemId }, data: { estado: "RESUELTO" } });
  });
}

/** Un coordinador verifica un caso: sube su estado y refresca la frescura. */
export async function verificarCaso(
  casoId: string,
  usuarioId: string,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const caso = await db.caso.findUnique({ where: { id: casoId }, select: { id: true } });
  if (!caso) throw new CoordinacionError("CASO_NO_ENCONTRADO", "El caso no existe.");

  await db.$transaction(async (tx) => {
    await tx.caso.update({
      where: { id: casoId },
      data: { estadoVerificacion: "VERIFICADO", verificadoPorId: usuarioId, lastVerifiedAt: ahora },
    });
    await tx.itemDeAyuda.updateMany({ where: { casoId }, data: { lastVerifiedAt: ahora } });
  });
}
