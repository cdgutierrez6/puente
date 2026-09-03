import type { EntradaTriage, ResultadoTriage, MotorTriage } from "./contract";
import type { CategoriaNecesidad, NivelUrgencia, FlagsVulnerabilidad } from "../domain/enums";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../domain/enums";

/**
 * FALLBACK DETERMINISTA por léxico (español + regionalismos). Se usa cuando la API de IA
 * no está disponible o falla. REQUISITO DURO: nunca lanza y nunca deja una solicitud sin
 * clasificar → siempre devuelve un ResultadoTriage con `fuente: "REGLAS"`.
 *
 * No pretende igualar a la IA: prioriza NO PERDER señal vital. Ante duda, escala la urgencia.
 */

/** Rango Unicode de marcas diacríticas combinantes (acentos, tildes) — escape ASCII, robusto en git. */
const DIACRITICOS_COMBINANTES = /[̀-ͯ]/g;

/** Normaliza: minúsculas, sin acentos, espacios colapsados → matching robusto a la ortografía real. */
function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(DIACRITICOS_COMBINANTES, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Léxico por categoría. El ORDEN del arreglo define la prioridad al elegir la primaria. */
const LEXICO_CATEGORIA: { categoria: CategoriaNecesidad; palabras: string[] }[] = [
  {
    categoria: "RESCATE_BUSQUEDA",
    palabras: ["atrapad", "sepultad", "derrumb", "escombro", "bajo la losa", "no puede salir", "enterrad", "desaparecid", "rescate"],
  },
  {
    categoria: "MEDICO",
    palabras: ["herid", "sangr", "no respira", "no reacciona", "infart", "convuls", "fractur", "insulina", "medicament", "ambulancia", "dolor de pecho", "inconsciente", "quemad"],
  },
  {
    categoria: "AGUA_POTABLE",
    palabras: [
      "agua potable", "sin agua", "no hay agua", "no tenemos agua", "necesitamos agua",
      "necesito agua", "falta agua", "hace falta agua", "quedamos sin agua", "agua limpia",
      "sed", "deshidrat",
    ],
  },
  {
    categoria: "REFUGIO",
    palabras: ["refugio", "sin techo", "casa cayo", "casa se cayo", "donde dormir", "albergue", "carpa", "frio", "a la intemperie", "sin vivienda"],
  },
  {
    categoria: "ALIMENTOS",
    palabras: ["comida", "aliment", "hambre", "mercado", "leche", "formula", "no hay que comer"],
  },
  {
    categoria: "HIGIENE",
    palabras: ["higien", "panal", "sanitari", "jabon", "aseo", "toallas", "letrina"],
  },
  {
    categoria: "COMUNICACION",
    palabras: ["senal", "telefono", "comunica", "cargar el celular", "sin bateria", "internet", "no hay luz"],
  },
];

/** Palabras que elevan la urgencia a CRÍTICO-VIDA sin importar la categoría. */
const PALABRAS_CRITICO_VIDA = ["atrapad", "sepultad", "no respira", "no reacciona", "inconsciente", "muriendo", "se muere", "infart", "desangr", "convuls"];
/** Palabras que marcan URGENTE. */
const PALABRAS_URGENTE = ["urgente", "grave", "rapido", "de inmediato", "ya mismo", "emergencia", "auxilio", "ayuda ya"];

/** Léxico de banderas de vulnerabilidad. */
const LEXICO_FLAGS: { flag: keyof FlagsVulnerabilidad; palabras: string[] }[] = [
  { flag: "ninos", palabras: ["nino", "nina", "bebe", "menor", "hijo", "hija", "recien nacido", "infante"] },
  { flag: "adultosMayores", palabras: ["adulto mayor", "anciano", "abuelo", "abuela", "tercera edad", "viejito"] },
  { flag: "discapacidad", palabras: ["discapac", "silla de ruedas", "postrad", "invident", "sordo", "no camina"] },
  { flag: "embarazadas", palabras: ["embaraz", "gestante", "en embarazo"] },
  { flag: "heridos", palabras: ["herid", "sangr", "fractur", "quemad", "golpe fuerte"] },
  { flag: "atrapados", palabras: ["atrapad", "sepultad", "bajo escombro", "enterrad", "no puede salir"] },
];

function contieneAlguna(texto: string, palabras: string[]): boolean {
  return palabras.some((p) => texto.includes(p));
}

function detectarCategorias(texto: string): {
  primaria: CategoriaNecesidad;
  secundarias: CategoriaNecesidad[];
} {
  const matches = LEXICO_CATEGORIA.filter((l) => contieneAlguna(texto, l.palabras)).map(
    (l) => l.categoria,
  );
  if (matches.length === 0) return { primaria: "OTROS", secundarias: [] };
  const [primaria, ...secundarias] = matches; // el orden del léxico ya es la prioridad
  return { primaria, secundarias };
}

function detectarUrgencia(texto: string, primaria: CategoriaNecesidad): NivelUrgencia {
  if (contieneAlguna(texto, PALABRAS_CRITICO_VIDA)) return "CRITICO_VIDA";
  if (primaria === "RESCATE_BUSQUEDA") return "CRITICO_VIDA";
  if (contieneAlguna(texto, PALABRAS_URGENTE)) return "URGENTE";
  if (primaria === "MEDICO") return "URGENTE";
  if (primaria === "OTROS") return "INFORMATIVO";
  return "MODERADO";
}

function detectarFlags(texto: string): FlagsVulnerabilidad {
  const flags: FlagsVulnerabilidad = { ...FLAGS_VULNERABILIDAD_VACIAS };
  for (const { flag, palabras } of LEXICO_FLAGS) {
    if (contieneAlguna(texto, palabras)) flags[flag] = true;
  }
  return flags;
}

/** Extrae un nº de personas si aparece cerca de palabras como "somos/personas/familia". */
function detectarNumeroPersonas(texto: string): number | null {
  const m = texto.match(/\b(\d{1,4})\s*(person|gente|familiar|somos|hab|adult|nino)/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (Number.isFinite(n) && n > 0 && n <= 100000) return n;
  }
  const m2 = texto.match(/\bsomos\s+(\d{1,4})\b/);
  if (m2) {
    const n = parseInt(m2[1], 10);
    if (Number.isFinite(n) && n > 0 && n <= 100000) return n;
  }
  return null;
}

/**
 * Motor de triage por reglas. Puro y sin IO → determinista y testeable.
 */
export const motorReglas: MotorTriage = {
  async clasificar(entrada: EntradaTriage): Promise<ResultadoTriage> {
    const texto = normalizar(entrada.texto ?? "");
    const { primaria, secundarias } = detectarCategorias(texto);
    const urgencia = detectarUrgencia(texto, primaria);
    const flags = detectarFlags(texto);
    const numeroPersonas = detectarNumeroPersonas(texto);

    // Confianza: MEDIA si reconocimos una categoría concreta, BAJA si cayó en OTROS.
    const confianza = primaria === "OTROS" ? "BAJA" : "MEDIA";

    const resumen = construirResumen(primaria, urgencia, flags, numeroPersonas);

    return {
      categoriaPrimaria: primaria,
      categoriasSecundarias: secundarias,
      urgencia,
      ubicacionTexto: entrada.ubicacionTexto?.trim() || null,
      numeroPersonas,
      flags,
      confianza,
      resumen,
      fuente: "REGLAS",
    };
  },
};

function construirResumen(
  categoria: CategoriaNecesidad,
  urgencia: NivelUrgencia,
  flags: FlagsVulnerabilidad,
  numeroPersonas: number | null,
): string {
  const partes: string[] = [categoria.replace(/_/g, " ").toLowerCase(), `urgencia ${urgencia.toLowerCase()}`];
  const activos = (Object.keys(flags) as (keyof FlagsVulnerabilidad)[]).filter((k) => flags[k]);
  if (activos.length) partes.push(`vulnerables: ${activos.join(", ")}`);
  if (numeroPersonas) partes.push(`${numeroPersonas} personas`);
  return partes.join(" · ");
}
