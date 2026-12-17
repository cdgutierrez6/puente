import { Prisma, type PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { hashearPassword } from "../../lib/password";
import type { RegistroOrg } from "./schema";

/**
 * Registro self-service de una organización. Crea, en UNA transacción: la Organizacion
 * (NO_VERIFICADA = pendiente de aprobación), un usuario VOLUNTARIO para iniciar sesión, y su
 * OfertaAyuda inicial. SEGURIDAD: la org queda sin nivel → no puede reclamar ni ver contacto
 * hasta que un coordinador la apruebe (cero auto-acceso a PII).
 */

export type CodigoRegistro = "EMAIL_EN_USO";

export class RegistroError extends Error {
  constructor(public readonly codigo: CodigoRegistro, mensaje: string) {
    super(mensaje);
    this.name = "RegistroError";
  }
}

function esViolacionUnica(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

interface Ctx {
  prisma?: PrismaClient;
  ahora?: Date;
}

export async function registrarOrganizacion(
  input: RegistroOrg,
  ctx: Ctx = {},
): Promise<{ organizacionId: string }> {
  const db = ctx.prisma ?? prismaDefault;
  const ahora = ctx.ahora ?? new Date();

  // Pre-chequeo amable (el unique de la DB es la garantía real ante concurrencia).
  const existe = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (existe) throw new RegistroError("EMAIL_EN_USO", "Ya existe una cuenta con ese correo.");

  const passwordHash = await hashearPassword(input.password);

  try {
    const organizacionId = await db.$transaction(async (tx) => {
      const org = await tx.organizacion.create({
        data: {
          nombre: input.nombre,
          contactoEmail: input.email,
          nivelVerificacion: "NO_VERIFICADA",
          acuerdoDatosAceptadoEn: ahora,
          zonaCoberturaCodMpio: input.zonaCobertura,
        },
        select: { id: true },
      });

      await tx.user.create({
        data: {
          email: input.email,
          nombre: input.contactoNombre,
          rol: "VOLUNTARIO",
          passwordHash,
          organizacionId: org.id,
        },
      });

      await tx.ofertaAyuda.create({
        data: {
          organizacionId: org.id,
          categorias: input.categorias,
          descripcion: input.descripcion,
          zonaCodMpio: input.zonaCobertura,
          activa: true,
        },
      });

      return org.id;
    });
    return { organizacionId };
  } catch (err) {
    // Carrera: el email se registró entre el pre-chequeo y el insert.
    if (esViolacionUnica(err)) throw new RegistroError("EMAIL_EN_USO", "Ya existe una cuenta con ese correo.");
    throw err;
  }
}
