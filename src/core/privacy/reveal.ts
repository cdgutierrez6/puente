import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { detectarCosecha } from "./geo";
import type {
  ServicioRevelacion,
  SolicitudRevelacion,
  ResultadoRevelacion,
} from "./contract";

/**
 * Revelación de contacto (core/privacy) — deny-by-default.
 *
 * Reglas (PLAN.md §6, §10.bis):
 *  - Solo con un Reclamo ACTIVO del solicitante sobre un item del caso.
 *  - Contacto MEDIADO (proxy) por defecto; DIRECTO solo para orgs VERIFICADA_ALTA.
 *  - Cada revelación se AUDITA (RevelacionContacto). Cosecha (N/hora) → congelar.
 *  - Si la PII ya se purgó (TTL), no se revela.
 * Ninguna otra ruta debe leer `caso_contacto` directamente.
 */

const VENTANA_COSECHA_MIN = 60;
const UMBRAL_COSECHA = 15; // revelaciones por hora y usuario antes de congelar

interface Deps {
  prisma?: PrismaClient;
  ahora?: Date;
}

export function crearServicioRevelacion(deps: Deps = {}): ServicioRevelacion {
  const db = deps.prisma ?? prismaDefault;

  return {
    async revelarContacto(sol: SolicitudRevelacion): Promise<ResultadoRevelacion> {
      const ahora = deps.ahora ?? new Date();

      // 1) Debe existir un reclamo ACTIVO del solicitante sobre un item de ESTE caso.
      const reclamo = await db.reclamo.findFirst({
        where: {
          id: sol.reclamoId,
          estado: "ACTIVO",
          item: { casoId: sol.casoId },
          // El reclamo debe pertenecer al solicitante (su org o su usuario).
          OR: [
            ...(sol.organizacionId ? [{ organizacionId: sol.organizacionId }] : []),
            { usuarioId: sol.usuarioId },
          ],
        },
        select: { id: true, organizacionId: true },
      });
      if (!reclamo) return { ok: false, motivo: "SIN_RECLAMO_ACTIVO" };

      // 2) PII disponible (no purgada por TTL).
      const caso = await db.caso.findUnique({
        where: { id: sol.casoId },
        select: { piiPurgadoEn: true, contacto: true },
      });
      if (!caso || caso.piiPurgadoEn) return { ok: false, motivo: "PII_PURGADA" };

      // 3) Anti-cosecha: cuántas revelaciones hizo este usuario en la última hora.
      const desde = new Date(ahora.getTime() - VENTANA_COSECHA_MIN * 60_000);
      const recientes = await db.revelacionContacto.findMany({
        where: { usuarioId: sol.usuarioId, reveladoEn: { gte: desde } },
        select: { reveladoEn: true },
      });
      const { congelar } = detectarCosecha(
        recientes.map((r) => r.reveladoEn),
        ahora,
        VENTANA_COSECHA_MIN,
        UMBRAL_COSECHA,
      );
      if (congelar) return { ok: false, motivo: "LIMITE_COSECHA" };

      // 4) Nivel de la organización decide MEDIADO vs DIRECTO.
      const org = reclamo.organizacionId
        ? await db.organizacion.findUnique({
            where: { id: reclamo.organizacionId },
            select: { nivelVerificacion: true },
          })
        : null;
      const directo = org?.nivelVerificacion === "VERIFICADA_ALTA";
      const tipo = directo ? "DIRECTO" : "MEDIADO";

      // 5) Auditar SIEMPRE la revelación (incluso la mediada).
      await db.revelacionContacto.create({
        data: {
          casoId: sol.casoId,
          reclamoId: reclamo.id,
          usuarioId: sol.usuarioId,
          organizacionId: reclamo.organizacionId,
          tipoRevelacion: tipo,
          ip: sol.ip,
        },
      });

      if (directo) {
        return {
          ok: true,
          tipo: "DIRECTO",
          telefono: caso.contacto?.telefono ?? "",
          direccionExacta: caso.contacto?.direccionExacta ?? null,
        };
      }
      // MEDIADO: no se entrega el teléfono crudo; se coordina por el relay de la plataforma.
      return {
        ok: true,
        tipo: "MEDIADO",
        canalProxy: "WHATSAPP",
        handleProxy: `puente-relay:${reclamo.id}`,
      };
    },
  };
}

export const servicioRevelacion: ServicioRevelacion = crearServicioRevelacion();
