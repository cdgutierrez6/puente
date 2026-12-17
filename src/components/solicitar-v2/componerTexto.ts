import { ATAJOS } from "../solicitar/constantes";
import type { CategoriaNecesidad, FlagsVulnerabilidad } from "../../core/domain/enums";

/**
 * Compone el `texto` que el contrato actual de POST /api/solicitudes exige (min 3, max 5000)
 * a partir de lo que la persona ELIGIÓ con botones en el wizard v2. Función pura, sin IO.
 *
 * Por qué existe: el servidor y el triaje por reglas leen texto libre. El wizard v2 no hace
 * escribir, así que este módulo traduce selecciones a frases que el triaje entiende, sin cambiar
 * el contrato (REGLA #6.0: solo añadir).
 *
 * Tres garantías, cada una con test (componerTexto.test.ts):
 *  1. EQUIVALENCIA: una sola categoría con atajo en v1 produce EXACTAMENTE la frase de ATAJOS.
 *     Las frases de esas categorías se leen de ATAJOS (una sola fuente de verdad), no se copian.
 *  2. NUNCA PRODUCE TELÉFONO NI DATO PERSONAL: el único número que emite es el de personas,
 *     acotado a 3 dígitos; el intake en demo rechaza con 422 desde 7 dígitos seguidos, correo o
 *     "calle 12". Por eso jamás se escribe "#", vías ni arrobas.
 *  3. NO EMPEORA LA PRIORIDAD: cada frase usa el léxico que reconoce `motorReglas`, y solo se
 *     AÑADE información; así el triaje por reglas nunca puntúa menos que con el texto v1.
 */

/** Mapeo atajo (v1) -> categoría. Un atajo nuevo sin entrada aquí rompe el test de cobertura. */
const CATEGORIA_DE_ATAJO: Record<(typeof ATAJOS)[number]["id"], CategoriaNecesidad> = {
  agua: "AGUA_POTABLE",
  comida: "ALIMENTOS",
  medico: "MEDICO",
  refugio: "REFUGIO",
  rescate: "RESCATE_BUSQUEDA",
};

/** Frases de las categorías que v1 no tenía como atajo (usan palabras del léxico de reglas.ts). */
const FRASES_NUEVAS: Partial<Record<CategoriaNecesidad, string>> = {
  HIGIENE: "Necesitamos artículos de higiene.",
  COMUNICACION: "Necesitamos comunicarnos.",
  OTROS: "Necesitamos ayuda.",
};

function construirFrasesDeNecesidad(): Record<CategoriaNecesidad, string> {
  const frases = { ...FRASES_NUEVAS } as Record<CategoriaNecesidad, string>;
  for (const atajo of ATAJOS) frases[CATEGORIA_DE_ATAJO[atajo.id]] = atajo.frase;
  return frases;
}

export const FRASE_POR_CATEGORIA: Readonly<Record<CategoriaNecesidad, string>> = construirFrasesDeNecesidad();

/**
 * Orden fijo de las frases: lo vital primero, sin depender del orden de los toques. Mismo
 * resultado para la misma selección = testeable, y quien lea el caso ve primero lo más grave.
 */
const ORDEN_CATEGORIAS: readonly CategoriaNecesidad[] = [
  "RESCATE_BUSQUEDA",
  "MEDICO",
  "AGUA_POTABLE",
  "REFUGIO",
  "ALIMENTOS",
  "HIGIENE",
  "COMUNICACION",
  "OTROS",
];

/** Frase por bandera. Todas casan con LEXICO_FLAGS de reglas.ts (ojo: el léxico tiene "adulto mayor" en singular; el plural "adultos mayores" NO casa). */
const FRASE_POR_BANDERA: Readonly<Record<keyof FlagsVulnerabilidad, string>> = {
  atrapados: "Hay personas atrapadas.",
  heridos: "Hay personas heridas.",
  ninos: "Hay niños o bebés.",
  embarazadas: "Hay mujeres embarazadas.",
  adultosMayores: "Hay un adulto mayor.",
  discapacidad: "Hay personas con discapacidad.",
};

const ORDEN_BANDERAS = Object.keys(FRASE_POR_BANDERA) as (keyof FlagsVulnerabilidad)[];

/** Tope de personas: 3 dígitos como máximo, muy lejos de los 7 que se confundirían con un teléfono. */
export const MAX_PERSONAS_EN_TEXTO = 999;

export interface SeleccionNecesidades {
  categorias: readonly CategoriaNecesidad[];
  /** Cuántas personas son. Vacío, 0, negativo o no finito = no se menciona. */
  personas?: number | null;
  vulnerabilidad?: Partial<FlagsVulnerabilidad>;
}

function frasePersonas(personas: number | null | undefined): string | null {
  if (personas == null || !Number.isFinite(personas)) return null;
  const n = Math.min(Math.floor(personas), MAX_PERSONAS_EN_TEXTO);
  if (n < 1) return null;
  // "Somos 1 personas" sería incorrecto; con una persona el triaje ya asume 1 por defecto (prioridad.ts).
  return n === 1 ? "Soy una persona sola." : `Somos ${n} personas.`;
}

/**
 * Devuelve el texto para el servidor, o "" si no hay NINGUNA selección (el wizard no debe dejar
 * enviar en ese caso: "" no pasa el mínimo de 3 caracteres del servidor).
 */
export function componerTexto(seleccion: SeleccionNecesidades): string {
  const elegidas = new Set(seleccion.categorias);
  const frases: string[] = ORDEN_CATEGORIAS.filter((c) => elegidas.has(c)).map((c) => FRASE_POR_CATEGORIA[c]);

  const personas = frasePersonas(seleccion.personas);
  if (personas) frases.push(personas);

  for (const bandera of ORDEN_BANDERAS) {
    if (seleccion.vulnerabilidad?.[bandera]) frases.push(FRASE_POR_BANDERA[bandera]);
  }
  return frases.join(" ");
}
