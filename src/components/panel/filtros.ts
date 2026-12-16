import type { EstadoItem, NivelPrioridad, Prisma } from "@prisma/client";
import { ESTADOS_FILTRABLES, NIVELES_PRIORIDAD } from "./etiquetas";

/**
 * Filtros y paginación de la lista de casos del panel. Viven en la URL (searchParams): se pueden
 * compartir, sobreviven a "atrás" y no exigen JavaScript (el formulario es un GET).
 *
 * Todo valor desconocido se IGNORA en vez de fallar: la URL la controla quien la escribe y un
 * parámetro viejo o mal copiado no debe tumbar el panel de una emergencia.
 */

/** Tope de casos por página: el `take: 100` que ya tenía el panel, ahora como tamaño de página. */
export const TAMANO_PAGINA = 100;
/** Evita un `skip` absurdo (p. ej. ?pagina=99999999999) que Postgres tendría que recorrer. */
const PAGINA_MAXIMA = 10_000;

export interface FiltrosCasos {
  prioridad?: NivelPrioridad;
  /** Código DANE del municipio (5 dígitos). */
  municipio?: string;
  estado?: EstadoItem;
  /** Solo casos con un ítem que reclamó el usuario actual. */
  mios: boolean;
  pagina: number;
}

type ParamsCrudos = Record<string, string | string[] | undefined>;

function primero(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor[0] : valor;
}

export function leerFiltros(params: ParamsCrudos): FiltrosCasos {
  const prioridad = primero(params.prioridad);
  const estado = primero(params.estado);
  const municipio = primero(params.municipio);
  const pagina = Number.parseInt(primero(params.pagina) ?? "1", 10);

  return {
    prioridad: NIVELES_PRIORIDAD.find((n) => n === prioridad),
    estado: ESTADOS_FILTRABLES.find((e) => e === estado),
    municipio: municipio && /^\d{5}$/.test(municipio) ? municipio : undefined,
    mios: primero(params.mios) === "1",
    pagina: Number.isInteger(pagina) && pagina >= 1 ? Math.min(pagina, PAGINA_MAXIMA) : 1,
  };
}

/** true si hay algún filtro activo (la página no cuenta: no restringe qué casos existen). */
export function hayFiltros(f: FiltrosCasos): boolean {
  return Boolean(f.prioridad || f.municipio || f.estado || f.mios);
}

/**
 * `where` de Prisma. Estado y "mis reclamos" se evalúan sobre el MISMO ítem: "mis casos en
 * progreso" significa un ítem en progreso reclamado por mí, no dos ítems distintos.
 */
export function construirWhere(f: FiltrosCasos, usuarioId: string): Prisma.CasoWhereInput {
  const filtroItem: Prisma.ItemDeAyudaWhereInput = {};
  if (f.estado) filtroItem.estado = f.estado;
  if (f.mios) filtroItem.reclamos = { some: { estado: "ACTIVO", usuarioId } };

  return {
    incidente: { fase: { not: "CERRADO" } },
    ...(f.prioridad ? { prioridadNivel: f.prioridad } : {}),
    ...(f.municipio ? { codMpio: f.municipio } : {}),
    ...(Object.keys(filtroItem).length > 0 ? { items: { some: filtroItem } } : {}),
  };
}

/** Orden total y estable: sin el desempate por id, la paginación podría repetir u omitir casos. */
export const ORDEN_CASOS: Prisma.CasoOrderByWithRelationInput[] = [
  { prioridad: "desc" },
  { creadoEn: "desc" },
  { id: "asc" },
];

export function paginasTotales(totalCasos: number): number {
  return Math.max(1, Math.ceil(totalCasos / TAMANO_PAGINA));
}

/** Query string canónica de los filtros (omite lo que está en su valor por defecto). */
export function hrefCasos(f: FiltrosCasos, base = "/panel"): string {
  const q = new URLSearchParams();
  if (f.prioridad) q.set("prioridad", f.prioridad);
  if (f.municipio) q.set("municipio", f.municipio);
  if (f.estado) q.set("estado", f.estado);
  if (f.mios) q.set("mios", "1");
  if (f.pagina > 1) q.set("pagina", String(f.pagina));
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}
