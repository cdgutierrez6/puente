import type { EstadoItem } from "@prisma/client";

/**
 * Qué acciones se ofrecen sobre un ítem de ayuda y cuál es LA principal. Regla de producto: una
 * sola acción primaria visible por ítem (la siguiente del flujo) y el resto en un menú, para que
 * en un teléfono el botón correcto sea obvio y los destructivos no queden a un dedo de distancia.
 * Pura para probar la matriz entera sin renderizar nada.
 */

export type AccionItem = "RECLAMAR" | "EN_PROGRESO" | "COMPLETAR" | "LIBERAR" | "DESCARTAR" | "VER_CONTACTO";

export interface ItemParaAcciones {
  estado: EstadoItem;
  /** Hay un reclamo ACTIVO sobre el ítem. */
  reclamado: boolean;
}

export interface AccionesDelItem {
  principal: AccionItem | null;
  secundarias: AccionItem[];
}

const NINGUNA: AccionesDelItem = { principal: null, secundarias: [] };

/**
 * `puedeOperar`: misma regla que aplican las server actions (core/organizaciones/permisos). Si el
 * actor no puede operar, ofrecer botones que el servidor va a rechazar solo genera errores.
 */
export function decidirAcciones(item: ItemParaAcciones, puedeOperar: boolean): AccionesDelItem {
  if (!puedeOperar) return NINGUNA;

  if (!item.reclamado) {
    return item.estado === "NUEVO" ? { principal: "RECLAMAR", secundarias: ["DESCARTAR"] } : NINGUNA;
  }

  // Con reclamo: el flujo avanza ASIGNADO → EN_PROGRESO → completado; liberar siempre disponible.
  if (item.estado === "ASIGNADO") {
    return { principal: "EN_PROGRESO", secundarias: ["VER_CONTACTO", "COMPLETAR", "LIBERAR"] };
  }
  return { principal: "COMPLETAR", secundarias: ["VER_CONTACTO", "LIBERAR"] };
}
