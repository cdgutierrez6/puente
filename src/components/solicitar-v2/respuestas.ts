import { CATEGORIAS_NECESIDAD, FLAGS_VULNERABILIDAD_VACIAS, type CategoriaNecesidad, type FlagsVulnerabilidad } from "../../core/domain/enums";
import { MAX_PERSONAS_EN_TEXTO } from "./componerTexto";
import type { LugarElegido, OpcionLugar } from "../lugar/tipos";
import type { NombreIcono } from "../ui/iconos";
import { TEXTO_NECESIDAD, TEXTO_REVISION, TEXTO_LUGAR_PASO } from "./textos";

/**
 * Estado y reglas PURAS del asistente (6 pasos con datos reales; 5 en demo, donde no se pide
 * ubicación ni teléfono). Nada de React ni de red: así cada regla
 * (¿se puede avanzar?, ¿qué paso sigue?, ¿se envía algo?) se prueba sin navegador.
 */

export type PasoWizard = 1 | 2 | 3 | 4 | 5;
export const PASO_LUGAR: PasoWizard = 1;
export const PASO_NECESIDAD: PasoWizard = 2;
export const PASO_PERSONAS: PasoWizard = 3;
export const PASO_UBICACION: PasoWizard = 4;
export const PASO_REVISION: PasoWizard = 5;

/**
 * Única fuente de verdad del recorrido. En demo el paso 4 no existe: no se pide ubicación ni
 * teléfono, y el contador tiene que contar solo lo que la persona verá.
 */
export function recorridoDePasos(modoDemo: boolean): readonly PasoWizard[] {
  return modoDemo
    ? [PASO_LUGAR, PASO_NECESIDAD, PASO_PERSONAS, PASO_REVISION]
    : [PASO_LUGAR, PASO_NECESIDAD, PASO_PERSONAS, PASO_UBICACION, PASO_REVISION];
}

/** Pantallas del recorrido + la de confirmación final. Datos reales: 6; demo: 5. */
export function totalPasos(modoDemo: boolean): number {
  return recorridoDePasos(modoDemo).length + 1;
}

/** Total con datos reales. Se conserva exportado (textos, tests); es `totalPasos(false)`. */
export const TOTAL_PASOS = totalPasos(false);

/** Número que se MUESTRA para un paso (1..N sin huecos). El paso interno no cambia: indexa TITULOS_PASO. */
export function numeroDePaso(paso: PasoWizard, modoDemo: boolean): number {
  return recorridoDePasos(modoDemo).indexOf(paso) + 1;
}

/** Único país donde Puente recibe solicitudes hasta que la decisión D8 cambie. */
export const PAIS_ATENDIDO = "CO";

/**
 * Países que se ofrecen en la lista (código ISO 3166-1 alfa-2 y nombre). No es un censo: es lo
 * bastante largo para que alguien de fuera encuentre el suyo sin escribir; los demás eligen
 * "No encuentro mi lugar", que lleva al mismo aviso. Colombia va primero y viene elegida.
 */
export const OPCIONES_PAIS: readonly OpcionLugar[] = [
  { codigo: "CO", nombre: "Colombia" },
  { codigo: "AR", nombre: "Argentina" },
  { codigo: "BO", nombre: "Bolivia" },
  { codigo: "BR", nombre: "Brasil" },
  { codigo: "CL", nombre: "Chile" },
  { codigo: "CR", nombre: "Costa Rica" },
  { codigo: "CU", nombre: "Cuba" },
  { codigo: "EC", nombre: "Ecuador" },
  { codigo: "SV", nombre: "El Salvador" },
  { codigo: "ES", nombre: "España" },
  { codigo: "US", nombre: "Estados Unidos" },
  { codigo: "GT", nombre: "Guatemala" },
  { codigo: "HN", nombre: "Honduras" },
  { codigo: "MX", nombre: "México" },
  { codigo: "NI", nombre: "Nicaragua" },
  { codigo: "PA", nombre: "Panamá" },
  { codigo: "PY", nombre: "Paraguay" },
  { codigo: "PE", nombre: "Perú" },
  { codigo: "DO", nombre: "República Dominicana" },
  { codigo: "UY", nombre: "Uruguay" },
  { codigo: "VE", nombre: "Venezuela" },
];

export interface Respuestas {
  pais: LugarElegido | null;
  departamento: LugarElegido | null;
  municipio: LugarElegido | null;
  categorias: readonly CategoriaNecesidad[];
  personas: number;
  vulnerabilidad: FlagsVulnerabilidad;
  /** El usuario tocó "Usar mi ubicación". La lectura en sí vive en `useUbicacion`. */
  compartirUbicacion: boolean;
  telefono: string;
  /** true = la persona pide por OTRA (TERCERO); entonces no se exige su consentimiento. */
  porOtraPersona: boolean;
  consentimiento: boolean;
  /** Texto libre opcional que acompaña lo elegido con botones. */
  detalle: string;
}

export const RESPUESTAS_INICIALES: Respuestas = {
  pais: { tipo: "opcion", codigo: PAIS_ATENDIDO, nombre: "Colombia" },
  departamento: null,
  municipio: null,
  categorias: [],
  personas: 1,
  vulnerabilidad: FLAGS_VULNERABILIDAD_VACIAS,
  compartirUbicacion: false,
  telefono: "",
  porOtraPersona: false,
  consentimiento: false,
  detalle: "",
};

/** Tope del texto libre opcional; muy por debajo de los 5000 que admite la API junto a lo compuesto. */
export const MAX_DETALLE = 500;

/** Un municipio de Colombia se envía por su código DANE de 5 dígitos (el contrato de la API). */
const CODIGO_MUNICIPIO = /^\d{5}$/;

export function estaEnColombia(r: Respuestas): boolean {
  return r.pais?.tipo === "opcion" && r.pais.codigo === PAIS_ATENDIDO;
}

/** Código DANE del municipio elegido, o null si no hay uno válido (p. ej. "No encuentro mi lugar"). */
export function codigoMunicipio(r: Respuestas): string | null {
  if (r.municipio?.tipo !== "opcion") return null;
  return CODIGO_MUNICIPIO.test(r.municipio.codigo) ? r.municipio.codigo : null;
}

/** El usuario pidió "No encuentro mi lugar" en departamento o municipio: la lista no le sirvió. */
export function lugarFueraDeLista(r: Respuestas): boolean {
  return r.departamento?.tipo === "no-encuentro" || r.municipio?.tipo === "no-encuentro";
}

/** Por qué no se puede enviar todavía. Cada motivo tiene su mensaje o su pantalla propia. */
export type MotivoBloqueo = "fuera-de-colombia" | "sin-municipio" | "sin-necesidad" | "sin-consentimiento";

/**
 * Primer motivo que impide enviar, o null si está listo. El orden es el del recorrido (lugar,
 * necesidad, consentimiento), así el asistente lleva a la persona al primer problema real.
 * En demo no se pide consentimiento: no se envía nada.
 */
export function motivoBloqueo(r: Respuestas, modoDemo: boolean): MotivoBloqueo | null {
  if (!estaEnColombia(r)) return "fuera-de-colombia";
  if (!codigoMunicipio(r)) return "sin-municipio";
  if (r.categorias.length === 0) return "sin-necesidad";
  if (!modoDemo && !r.porOtraPersona && !r.consentimiento) return "sin-consentimiento";
  return null;
}

const MENSAJE_PASO: Partial<Record<MotivoBloqueo, string>> = {
  "sin-municipio": "Elige tu departamento y tu municipio de la lista.",
  "sin-necesidad": TEXTO_NECESIDAD.sinElegir,
  "sin-consentimiento": TEXTO_REVISION.sinConsentimiento,
};

/** Lo que puede bloquear cada paso (los pasos 3 y 4 son opcionales y nunca bloquean). */
const MOTIVO_DEL_PASO: Record<PasoWizard, MotivoBloqueo | null> = {
  1: "sin-municipio",
  2: "sin-necesidad",
  3: null,
  4: null,
  5: "sin-consentimiento",
};

/** Mensaje para el paso actual si no se puede avanzar; null si se puede. */
export function errorDelPaso(paso: PasoWizard, r: Respuestas, modoDemo: boolean): string | null {
  const motivo = MOTIVO_DEL_PASO[paso];
  if (!motivo) return null;
  const actual = motivoBloqueo(r, modoDemo);
  // El orden del recorrido garantiza que, si el bloqueo actual es de un paso posterior, este paso ya está bien.
  if (actual !== motivo) return null;
  return MENSAJE_PASO[motivo] ?? null;
}

/** Paso que sigue en el recorrido del modo (en demo se salta el 4). El último se queda donde está. */
export function pasoSiguiente(paso: PasoWizard, modoDemo: boolean): PasoWizard {
  const recorrido = recorridoDePasos(modoDemo);
  return recorrido[recorrido.indexOf(paso) + 1] ?? recorrido[recorrido.length - 1];
}

export function pasoAnterior(paso: PasoWizard, modoDemo: boolean): PasoWizard {
  const recorrido = recorridoDePasos(modoDemo);
  return recorrido[recorrido.indexOf(paso) - 1] ?? recorrido[0];
}

/** Acota personas a 1..999 (el límite del texto compuesto). Lo no numérico vuelve a 1. */
export function acotarPersonas(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_PERSONAS_EN_TEXTO, Math.max(1, Math.floor(n)));
}

/** Pasa una categoría de elegida a no elegida y al revés, sin importar el orden de los toques. */
export function alternarCategoria(actuales: readonly CategoriaNecesidad[], c: CategoriaNecesidad): CategoriaNecesidad[] {
  return actuales.includes(c) ? actuales.filter((x) => x !== c) : [...actuales, c];
}

/** ¿Hay riesgo para la vida? Entonces el 123 se muestra por encima de todo (nunca se promete rescate). */
export function haySenalDePeligro(r: Respuestas): boolean {
  return r.categorias.includes("RESCATE_BUSQUEDA") || r.vulnerabilidad.atrapados || r.vulnerabilidad.heridos;
}

/** Ficha por categoría: mapeo 1:1 con `CategoriaNecesidad` (el tipo `Record` obliga a no olvidar ninguna). */
export const FICHA_POR_CATEGORIA: Readonly<Record<CategoriaNecesidad, { etiqueta: string; icono: NombreIcono }>> = {
  RESCATE_BUSQUEDA: { etiqueta: "Rescate o búsqueda", icono: "rescate" },
  MEDICO: { etiqueta: "Atención médica", icono: "salud" },
  AGUA_POTABLE: { etiqueta: "Agua", icono: "agua" },
  ALIMENTOS: { etiqueta: "Comida", icono: "comida" },
  REFUGIO: { etiqueta: "Un lugar donde quedarnos", icono: "refugio" },
  HIGIENE: { etiqueta: "Higiene", icono: "higiene" },
  COMUNICACION: { etiqueta: "Comunicarnos", icono: "telefono" },
  OTROS: { etiqueta: "Otra cosa", icono: "mensaje" },
};

/** Orden en que se muestran las fichas: lo vital primero. Debe contener cada categoría una vez (test). */
export const ORDEN_FICHAS: readonly CategoriaNecesidad[] = [...CATEGORIAS_NECESIDAD];

/** Fichas de vulnerabilidad: clave del contrato, texto visible e icono. */
export const FICHA_VULNERABILIDAD: ReadonlyArray<{ clave: keyof FlagsVulnerabilidad; etiqueta: string; icono: NombreIcono }> = [
  { clave: "atrapados", etiqueta: "Personas atrapadas", icono: "advertencia" },
  { clave: "heridos", etiqueta: "Personas heridas", icono: "herido" },
  { clave: "ninos", etiqueta: "Niños o bebés", icono: "nino" },
  { clave: "adultosMayores", etiqueta: "Adultos mayores", icono: "mayor" },
  { clave: "embarazadas", etiqueta: "Embarazadas", icono: "embarazada" },
  { clave: "discapacidad", etiqueta: "Personas con discapacidad", icono: "personas" },
];

/** Texto del lugar para la revisión: "Medellín, Antioquia". */
export function nombreDelLugar(r: Respuestas): string {
  const municipio = r.municipio?.tipo === "opcion" ? r.municipio.nombre : null;
  const departamento = r.departamento?.tipo === "opcion" ? r.departamento.nombre : null;
  return [municipio, departamento].filter(Boolean).join(", ") || TEXTO_LUGAR_PASO.municipio;
}

/** Mensaje de un bloqueo para mostrarlo en el paso donde se corrige; null si tiene pantalla propia. */
export function mensajeDeBloqueo(motivo: MotivoBloqueo): string | null {
  return MENSAJE_PASO[motivo] ?? null;
}

/** Paso donde se corrige cada bloqueo (el asistente vuelve allí si el envío lo detecta tarde). */
export const PASO_DEL_BLOQUEO: Record<MotivoBloqueo, PasoWizard> = {
  "fuera-de-colombia": PASO_LUGAR,
  "sin-municipio": PASO_LUGAR,
  "sin-necesidad": PASO_NECESIDAD,
  "sin-consentimiento": PASO_REVISION,
};
