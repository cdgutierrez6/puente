import type { PrismaClient } from "@prisma/client";
import { prisma as prismaDefault } from "../../lib/db";
import { getIncidenteActivo } from "../incidentes/activo";
import { NIVELES_OPERAN } from "../organizaciones/aprobacion";
import { motorMatching } from "./motor";
import type { ItemAbierto, CapacidadAyuda } from "./contract";

/**
 * Sugerencias de match para el panel: cruza los items ABIERTOS del incidente activo con las
 * ofertas de ayuda de organizaciones APROBADAS (nivel > NO_VERIFICADA). SUGIERE; un humano asigna.
 * El motor (motorMatching) es puro; aquí solo se lo alimenta con datos y se enriquece para la UI.
 */
export interface SugerenciaUI {
  itemId: string;
  categoria: string;
  municipio: string;
  prioridadNivel: string;
  candidatos: { organizacion: string; score: number; razones: string[] }[];
}

export async function sugerenciasDePanel(
  db: PrismaClient = prismaDefault,
  incidenteIdOverride?: string,
): Promise<SugerenciaUI[]> {
  const incidenteId = incidenteIdOverride ?? (await getIncidenteActivo(db))?.id;
  if (!incidenteId) return [];

  const items = await db.itemDeAyuda.findMany({
    where: { estado: "NUEVO", caso: { incidenteId } },
    include: { caso: { select: { codMpio: true, prioridad: true, prioridadNivel: true, municipio: { select: { nombre: true } } } } },
    take: 300,
  });

  // Ofertas de organizaciones APROBADAS (una org no aprobada no debe recibir sugerencias/PII).
  // La allowlist de niveles se deriva de NIVELES_OPERAN (fuente única con orgAprobada) → un nivel
  // nuevo del enum queda FUERA por omisión (fail-closed) y no diverge de la regla de operación.
  const ofertas = await db.ofertaAyuda.findMany({
    where: { activa: true, organizacion: { nivelVerificacion: { in: [...NIVELES_OPERAN] } } },
    include: { organizacion: { select: { id: true, nombre: true } } },
  });

  const capacidades: CapacidadAyuda[] = ofertas.map((o) => ({
    organizacionId: o.organizacionId,
    usuarioId: null,
    categorias: o.categorias,
    zonaCodMpio: o.zonaCodMpio,
  }));
  const nombreOrg = new Map(ofertas.map((o) => [o.organizacionId, o.organizacion?.nombre ?? "—"]));

  const abiertos: ItemAbierto[] = items.map((i) => ({
    itemId: i.id,
    categoria: i.categoria,
    codMpio: i.caso.codMpio,
    prioridad: i.caso.prioridad,
    prioridadNivel: i.caso.prioridadNivel,
    lastVerifiedAt: i.lastVerifiedAt,
  }));

  const sugerencias = motorMatching.sugerir(abiertos, capacidades);

  // Agrupa por item (top candidatos por score) y enriquece para la UI.
  const porItem = new Map<string, SugerenciaUI>();
  for (const it of items) {
    porItem.set(it.id, {
      itemId: it.id,
      categoria: it.categoria,
      municipio: it.caso.municipio.nombre,
      prioridadNivel: it.caso.prioridadNivel,
      candidatos: [],
    });
  }
  for (const s of sugerencias) {
    const ui = porItem.get(s.itemId);
    if (!ui) continue;
    ui.candidatos.push({
      organizacion: nombreOrg.get(s.ayudante.organizacionId ?? "") ?? "—",
      score: s.score,
      razones: s.razones,
    });
  }

  // Solo items con al menos un candidato, ordenados por prioridad del caso.
  return [...porItem.values()]
    .filter((u) => u.candidatos.length > 0)
    .map((u) => ({ ...u, candidatos: u.candidatos.slice(0, 3) }));
}
