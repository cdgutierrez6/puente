/**
 * Constructor de consejos en BORRADOR (T10.14).
 *
 * Una sola función para que TODO consejo nuevo nazca igual: `estado: "borrador"`, versión 1 y
 * `proximaRevision` calculada con el plazo de su prioridad (la política vive en `tipos.ts`, no se
 * repite aquí). Así nadie puede "olvidar" dejar un consejo sin firmar: publicarlo es un cambio
 * explícito de `estado` más firmas reales, nunca un valor por defecto.
 */
import {
  MESES_REVISION_POR_PRIORIDAD,
  type Bloqueo,
  type Certeza,
  type CondicionesConsejo,
  type Consejo,
  type FaseConsejo,
  type FuenteRef,
  type Prioridad,
} from "../../tipos";

/** Fecha de redacción de la v1. `vigenteDesde` de un borrador es solo informativo hasta publicarse. */
export const FECHA_REDACCION_V1 = "2026-12-15";

/**
 * Consejo cuya amenaza todavía no existe en `TIPOS_INCIDENTE` (tsunami y volcán esperan la
 * migración M3a). Es un `Consejo` en todo salvo en `amenaza`, que aquí es el id FUTURO acordado en 13.
 */
export type ConsejoDeAmenazaFutura<A extends string> = Omit<Consejo, "amenaza"> & { amenaza: A };

export interface EntradaConsejoBorrador<A extends string> {
  /** Primer tramo del id ("sismo", "global.sismo"...). Sin guiones en el primer segmento. */
  prefijo: string;
  amenaza: A;
  fase: FaseConsejo;
  /** Último tramo del id: describe la acción ("proteger-sin-correr"). Nunca se reutiliza. */
  slug: string;
  prioridad: Prioridad;
  orden: number;
  es: string;
  en?: string;
  certeza: Certeza;
  fuentes: FuenteRef[];
  pais?: string;
  regiones?: string[];
  condiciones?: CondicionesConsejo;
  dependePais?: boolean;
  bloqueos?: Bloqueo[];
  notaConflicto?: string;
  reemplazaA?: string;
}

/** Suma meses en UTC (sin depender de la zona horaria de quien corre el build). */
export function sumarMesesIso(iso: string, meses: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1 + meses, d)).toISOString().slice(0, 10);
}

export function consejoBorrador<A extends string>(e: EntradaConsejoBorrador<A>): ConsejoDeAmenazaFutura<A> {
  return {
    id: `${e.prefijo}.${e.fase}.${e.slug}`,
    amenaza: e.amenaza,
    fase: e.fase,
    prioridad: e.prioridad,
    orden: e.orden,
    ambito: { pais: e.pais ?? "CO", ...(e.regiones ? { regiones: e.regiones } : {}) },
    ...(e.condiciones ? { condiciones: e.condiciones } : {}),
    texto: { es: e.es, ...(e.en ? { en: e.en } : {}) },
    fuentes: e.fuentes,
    certeza: e.certeza,
    dependePais: e.dependePais ?? false,
    bloqueos: e.bloqueos ?? [],
    ...(e.notaConflicto ? { notaConflicto: e.notaConflicto } : {}),
    version: 1,
    estado: "borrador",
    vigenteDesde: FECHA_REDACCION_V1,
    proximaRevision: sumarMesesIso(FECHA_REDACCION_V1, MESES_REVISION_POR_PRIORIDAD[e.prioridad]),
    ...(e.reemplazaA ? { reemplazaA: e.reemplazaA } : {}),
  };
}
