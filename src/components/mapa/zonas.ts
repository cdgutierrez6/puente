import type { ZonaMapa } from "@/core/zones/mapa";
import { UMBRAL_K_ANONIMATO } from "@/core/zones/contract";

/**
 * Lógica PURA del mapa público (sin DOM, sin MapLibre): clasificación por criticidad, orden,
 * textos y validación de la respuesta de /api/mapa. Una sola fuente de verdad que comparten el
 * mapa, la lista accesible y la leyenda, para que los tres nunca discrepen.
 */

export type { ZonaMapa };
export { UMBRAL_K_ANONIMATO };

export type NivelZona = "critico" | "alta" | "activa";
export type FormaMarcador = "rombo" | "cuadrado" | "circulo";

export interface DescripcionNivel {
  etiqueta: string;
  /** Regla que ve el ciudadano en la leyenda; debe coincidir con `nivelDeZona`. */
  regla: string;
  /** La forma acompaña al color: el estado no se transmite solo por color (WCAG 1.4.1). */
  forma: FormaMarcador;
  /** Fondo del marcador. Texto blanco/negro según `textoOscuro`; ambos >= 4,5:1. */
  fondo: string;
  textoOscuro: boolean;
}

/** Más de este total (sin críticas) se considera "alta demanda". */
export const TOTAL_ALTA_DEMANDA = 5;

export const NIVELES: Record<NivelZona, DescripcionNivel> = {
  critico: {
    etiqueta: "Crítica",
    regla: "Tiene al menos una solicitud crítica",
    forma: "rombo",
    fondo: "#b91c1c",
    textoOscuro: false,
  },
  alta: {
    etiqueta: "Alta demanda",
    regla: `Sin críticas, con más de ${TOTAL_ALTA_DEMANDA} solicitudes activas`,
    forma: "cuadrado",
    fondo: "#c2410c",
    textoOscuro: false,
  },
  activa: {
    etiqueta: "Activa",
    regla: `Sin críticas, con ${TOTAL_ALTA_DEMANDA} solicitudes activas o menos`,
    forma: "circulo",
    fondo: "#eab308",
    textoOscuro: true,
  },
};

/** Orden de severidad: el índice menor es más urgente. */
export const ORDEN_NIVELES: readonly NivelZona[] = ["critico", "alta", "activa"];

export function nivelDeZona(z: Pick<ZonaMapa, "total" | "criticos">): NivelZona {
  if (z.criticos > 0) return "critico";
  if (z.total > TOTAL_ALTA_DEMANDA) return "alta";
  return "activa";
}

/** Más urgente primero; a igual nivel, más críticas, luego más solicitudes, luego nombre. */
export function ordenarPorCriticidad(zonas: readonly ZonaMapa[]): ZonaMapa[] {
  return [...zonas].sort(
    (a, b) =>
      ORDEN_NIVELES.indexOf(nivelDeZona(a)) - ORDEN_NIVELES.indexOf(nivelDeZona(b)) ||
      b.criticos - a.criticos ||
      b.total - a.total ||
      a.nombre.localeCompare(b.nombre, "es"),
  );
}

const plural = (n: number, singular: string, pluralTxt: string) => `${n} ${n === 1 ? singular : pluralTxt}`;

/** Conteos de una zona en texto ("5 solicitudes activas", "2 críticas"...); los comparten el popup y el nombre accesible. */
export function conteosZona(z: ZonaMapa): string[] {
  const partes = [plural(z.total, "solicitud activa", "solicitudes activas")];
  if (z.criticos > 0) partes.push(plural(z.criticos, "crítica", "críticas"));
  if (z.desactualizados > 0) partes.push(plural(z.desactualizados, "desactualizada", "desactualizadas"));
  return partes;
}

/** Frase única que leen lectores de pantalla en el marcador y que resume la fila de la lista. */
export function resumenZona(z: ZonaMapa): string {
  return [`${z.nombre}: ${NIVELES[nivelDeZona(z)].etiqueta}`, ...conteosZona(z)].join(", ");
}

/** El proveedor/contrato devolvió algo que no es la forma esperada. */
export class RespuestaMapaInvalida extends Error {
  constructor(detalle: string) {
    super(`Respuesta de /api/mapa inválida: ${detalle}`);
    this.name = "RespuestaMapaInvalida";
  }
}

const esNumeroFinito = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function leerZona(crudo: unknown, indice: number): ZonaMapa {
  if (typeof crudo !== "object" || crudo === null) throw new RespuestaMapaInvalida(`zona ${indice} no es un objeto`);
  const z = crudo as Record<string, unknown>;
  const { codMpio, nombre, lat, lng, total, criticos, desactualizados } = z;
  if (typeof codMpio !== "string" || typeof nombre !== "string") {
    throw new RespuestaMapaInvalida(`zona ${indice} sin codMpio/nombre`);
  }
  if (!esNumeroFinito(lat) || !esNumeroFinito(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new RespuestaMapaInvalida(`zona ${indice} con coordenadas inválidas`);
  }
  if (!esNumeroFinito(total) || !esNumeroFinito(criticos) || !esNumeroFinito(desactualizados)) {
    throw new RespuestaMapaInvalida(`zona ${indice} con conteos inválidos`);
  }
  return { codMpio, nombre, lat, lng, total, criticos, desactualizados };
}

/**
 * Valida el JSON de /api/mapa. Falla en alto (lanza) en vez de pintar un mapa a medias: el
 * llamador lo convierte en el estado de error con reintento.
 */
export function leerZonas(json: unknown): ZonaMapa[] {
  if (typeof json !== "object" || json === null || !Array.isArray((json as { data?: unknown }).data)) {
    throw new RespuestaMapaInvalida("falta el arreglo data");
  }
  return ((json as { data: unknown[] }).data).map(leerZona);
}

/** Cuántas zonas hay en cada nivel; alimenta la leyenda con cifras. Siempre trae los tres niveles. */
export function contarPorNivel(zonas: readonly Pick<ZonaMapa, "total" | "criticos">[]): Record<NivelZona, number> {
  const cuentas: Record<NivelZona, number> = { critico: 0, alta: 0, activa: 0 };
  for (const z of zonas) cuentas[nivelDeZona(z)] += 1;
  return cuentas;
}

export interface FiltroZonas {
  /** `null` = todos los niveles. */
  nivel: NivelZona | null;
  /** Parte del nombre del municipio, sin importar tildes ni mayúsculas. */
  texto: string;
}

export const SIN_FILTRO: FiltroZonas = { nivel: null, texto: "" };

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

/**
 * Solo OCULTA zonas ya publicadas: nunca parte sus cifras en subgrupos (p. ej. por tipo de
 * necesidad), porque un subgrupo puede quedar por debajo del piso de k-anonimato.
 */
export function filtrarZonas(zonas: readonly ZonaMapa[], { nivel, texto }: FiltroZonas): ZonaMapa[] {
  const buscado = normalizar(texto);
  return zonas.filter((z) => (nivel === null || nivelDeZona(z) === nivel) && normalizar(z.nombre).includes(buscado));
}
