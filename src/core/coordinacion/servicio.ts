import { Prisma, type PrismaClient, type Rol } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { FRESCURA_HORAS } from "../intake/derivar";
import { cerrarSesionesDeReclamo, cerrarSesionesDeItem } from "../relay/cierre";

/**
 * Servicio de coordinación: reclamar / liberar / completar items y verificar casos.
 * El "reclamo" es el match — ONLINE-ONLY, con 1 activo por item (índice único parcial).
 *
 * AUTORIZACIÓN POR RECURSO (Broken Access Control): liberar/completar exigen que el reclamo
 * PERTENEZCA al solicitante (su org o su usuario), salvo rol privilegiado (COORDINADOR/ADMIN).
 * El ownership se comprueba en el SERVICIO (fuente de verdad), no solo en la UI.
 */

export type CodigoCoordinacion =
  | "ITEM_NO_ENCONTRADO"
  | "ITEM_NO_DISPONIBLE"
  | "YA_RECLAMADO"
  | "RECLAMO_NO_ENCONTRADO"
  | "CASO_NO_ENCONTRADO";

export class CoordinacionError extends Error {
  constructor(public readonly codigo: CodigoCoordinacion, mensaje: string) {
    super(mensaje);
    this.name = "CoordinacionError";
  }
}

/** Quién ejecuta la acción (para autorización por recurso). */
export interface Solicitante {
  usuarioId: string;
  organizacionId?: string | null;
  rol: Rol;
}

function esPrivilegiado(rol: Rol): boolean {
  return rol === "COORDINADOR" || rol === "ADMIN";
}

/** Filtro de propiedad de un reclamo: por org o por usuario, salvo rol privilegiado. */
function filtroPropiedad(sol: Solicitante): Prisma.ReclamoWhereInput {
  if (esPrivilegiado(sol.rol)) return {};
  return {
    OR: [
      ...(sol.organizacionId ? [{ organizacionId: sol.organizacionId }] : []),
      { usuarioId: sol.usuarioId },
    ],
  };
}

/** ¿El reclamo pertenece al solicitante (su org o su usuario)? Chequeo en memoria. */
function esPropio(reclamo: { organizacionId: string | null; usuarioId: string | null }, sol: Solicitante): boolean {
  if (sol.organizacionId && reclamo.organizacionId === sol.organizacionId) return true;
  return reclamo.usuarioId === sol.usuarioId;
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

/**
 * Reclama un item DISPONIBLE (estado NUEVO): crea el Reclamo ACTIVO y marca el item ASIGNADO,
 * atómico. El índice único parcial impide dos reclamos activos (concurrencia); el guard de
 * estado impide re-reclamar un item ya resuelto/duplicado (que reabriría el reveal de su PII).
 */
export async function reclamarItem(input: ReclamarInput, ctx: Ctx = {}): Promise<{ reclamoId: string }> {
  const db = ctx.prisma ?? prismaDefault;
  const item = await db.itemDeAyuda.findUnique({ where: { id: input.itemId }, select: { id: true } });
  if (!item) throw new CoordinacionError("ITEM_NO_ENCONTRADO", "El item no existe.");

  try {
    const reclamoId = await db.$transaction(async (tx) => {
      // El índice único parcial rechaza un 2º reclamo ACTIVO concurrente → P2002.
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
      // Solo un item NUEVO puede pasar a ASIGNADO. Si no lo está, revertimos todo.
      const upd = await tx.itemDeAyuda.updateMany({
        where: { id: input.itemId, estado: "NUEVO" },
        data: { estado: "ASIGNADO" },
      });
      if (upd.count !== 1) {
        throw new CoordinacionError("ITEM_NO_DISPONIBLE", "El item no está disponible para reclamar.");
      }
      return reclamo.id;
    });
    return { reclamoId };
  } catch (err) {
    if (err instanceof CoordinacionError) throw err;
    if (esViolacionUnica(err)) {
      throw new CoordinacionError("YA_RECLAMADO", "Otro equipo ya reclamó este item.");
    }
    throw err;
  }
}

/** Libera un reclamo activo PROPIO (o cualquiera si es privilegiado) de vuelta al pool. */
export async function liberarItem(
  reclamoId: string,
  notas: string | null,
  sol: Solicitante,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const reclamo = await db.reclamo.findFirst({
    where: { id: reclamoId, estado: "ACTIVO", ...filtroPropiedad(sol) },
    select: { id: true, itemId: true },
  });
  if (!reclamo) throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No hay un reclamo activo tuyo.");

  await db.$transaction(async (tx) => {
    await tx.reclamo.update({
      where: { id: reclamo.id },
      data: { estado: "LIBERADO", liberadoEn: ahora, notasLiberacion: notas },
    });
    await tx.itemDeAyuda.update({ where: { id: reclamo.itemId }, data: { estado: "NUEVO" } });
    await cerrarSesionesDeReclamo(tx, reclamo.id, "reclamo liberado", ahora);
  });
}

/** Marca un reclamo PROPIO (o cualquiera si es privilegiado) como completado; item resuelto. */
export async function completarItem(
  reclamoId: string,
  sol: Solicitante,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const reclamo = await db.reclamo.findFirst({
    where: { id: reclamoId, estado: "ACTIVO", ...filtroPropiedad(sol) },
    select: { id: true, itemId: true },
  });
  if (!reclamo) throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No hay un reclamo activo tuyo.");

  await db.$transaction(async (tx) => {
    await tx.reclamo.update({
      where: { id: reclamo.id },
      data: { estado: "COMPLETADO", completadoEn: ahora },
    });
    await tx.itemDeAyuda.update({ where: { id: reclamo.itemId }, data: { estado: "RESUELTO" } });
    await cerrarSesionesDeReclamo(tx, reclamo.id, "atención completada", ahora);
  });
}

/** Estados terminales "no servible" a los que un coordinador puede cerrar un item. */
export type EstadoDescarte = "DUPLICADO" | "FUERA_ALCANCE" | "YA_NO_NECESARIO" | "HECHO_POR_OTROS";

/**
 * Cierra un item como no-servible (libera su reclamo activo, si lo hay). AUTORIZACIÓN POR RECURSO:
 * un no-privilegiado sólo puede descartar un item SIN reclamo activo (del pool) o uno cuyo reclamo
 * activo sea PROPIO — nunca uno reclamado por otro equipo (eso cerraría su trabajo y liberaría su
 * reclamo). Un COORDINADOR/ADMIN puede descartar cualquiera. El `sol` es obligatorio para el gate.
 */
export async function descartarItem(
  itemId: string,
  estado: EstadoDescarte,
  sol: Solicitante,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();

  // Chequeo de ownership y mutación en la MISMA transacción (evita el TOCTOU de verificar fuera y
  // mutar dentro). La liberación va acotada con filtroPropiedad(sol) → un no-privilegiado NUNCA
  // libera un reclamo ajeno, ni siquiera si aparece en la ventana de carrera (para él es {} vacío
  // sólo si es privilegiado; si no, sólo sus propios reclamos).
  await db.$transaction(async (tx) => {
    const item = await tx.itemDeAyuda.findUnique({
      where: { id: itemId },
      select: {
        id: true,
        reclamos: { where: { estado: "ACTIVO" }, select: { organizacionId: true, usuarioId: true }, take: 1 },
      },
    });
    if (!item) throw new CoordinacionError("ITEM_NO_ENCONTRADO", "El item no existe.");

    // Broken Access Control: sin privilegio, no se puede descartar un item reclamado por OTRO.
    const activo = item.reclamos[0];
    if (!esPrivilegiado(sol.rol) && activo && !esPropio(activo, sol)) {
      throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No puedes descartar un item reclamado por otro equipo.");
    }

    await tx.reclamo.updateMany({
      where: { itemId, estado: "ACTIVO", ...filtroPropiedad(sol) },
      data: { estado: "LIBERADO", liberadoEn: ahora, notasLiberacion: `descartado: ${estado}` },
    });
    await tx.itemDeAyuda.update({ where: { id: itemId }, data: { estado } });
    await cerrarSesionesDeItem(tx, itemId, `item descartado: ${estado}`, ahora);
  });
}

/** Mueve un item ASIGNADO (con reclamo propio activo) a EN_PROGRESO. */
export async function marcarEnProgreso(reclamoId: string, sol: Solicitante, ctx: Ctx = {}): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const reclamo = await db.reclamo.findFirst({
    where: { id: reclamoId, estado: "ACTIVO", ...filtroPropiedad(sol) },
    select: { id: true, itemId: true },
  });
  if (!reclamo) throw new CoordinacionError("RECLAMO_NO_ENCONTRADO", "No hay un reclamo activo tuyo.");
  await db.itemDeAyuda.update({ where: { id: reclamo.itemId }, data: { estado: "EN_PROGRESO" } });
}

/** Un coordinador verifica un caso: sube su estado y refresca la frescura de sus items. */
export async function verificarCaso(
  casoId: string,
  usuarioId: string,
  ctx: Ctx = {},
): Promise<void> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();
  const caso = await db.caso.findUnique({ where: { id: casoId }, select: { id: true } });
  if (!caso) throw new CoordinacionError("CASO_NO_ENCONTRADO", "El caso no existe.");

  const nuevaCaduca = new Date(ahora.getTime() + FRESCURA_HORAS * 3_600_000);
  await db.$transaction(async (tx) => {
    await tx.caso.update({
      where: { id: casoId },
      data: {
        estadoVerificacion: "VERIFICADO",
        verificadoPorId: usuarioId,
        lastVerifiedAt: ahora,
        caducaEn: nuevaCaduca, // re-confirmar refresca la frescura
      },
    });
    // Solo refrescamos los items ACTIVOS; los terminados (resuelto/duplicado/…) no se re-frescan.
    await tx.itemDeAyuda.updateMany({
      where: { casoId, estado: { in: ["NUEVO", "ASIGNADO", "EN_PROGRESO"] } },
      data: { lastVerifiedAt: ahora, caducaEn: nuevaCaduca },
    });
  });
}
