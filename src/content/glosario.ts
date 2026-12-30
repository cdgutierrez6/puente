import type { NivelPrioridad } from "@/core/domain/enums";

/**
 * Glosario ÚNICO de la interfaz: cada término visible al usuario se escribe aquí y en ningún
 * otro sitio. Un mismo concepto con dos nombres ("Reclamar" en el panel, "Tomar caso" en la
 * ayuda) es una fuente de confusión para quien coordina bajo presión.
 *
 * Las claves de prioridad son las del dominio (src/core/domain/enums.ts): un test comprueba que
 * no falte ninguna, de modo que añadir un nivel nuevo sin etiqueta rompe la build.
 */

/** Nombre corto del nivel (insignias, tablas, filtros). Siempre con tilde. */
export const ETIQUETA_PRIORIDAD: Record<NivelPrioridad, string> = {
  CRITICO: "Crítico",
  ALTO: "Alto",
  MEDIO: "Medio",
  INFORMATIVO: "Informativo",
};

/**
 * Frase para quien pidió ayuda ("Prioridad: Crítica — …"). Concuerda en femenino con "prioridad"
 * y no depende de quién la lea: sirve igual en la confirmación y en el seguimiento.
 */
export const PRIORIDAD_HUMANA: Record<NivelPrioridad, string> = {
  CRITICO: "Crítica — marcada como riesgo para la vida.",
  ALTO: "Alta — se revisa antes que otras. No podemos asegurar cuándo recibirás respuesta.",
  MEDIO: "Media.",
  INFORMATIVO: "Informativa.",
};

/** Sin datos reales nadie revisa nada: la prioridad se muestra como lo que es, un cálculo por reglas. */
export const PRIORIDAD_CALCULADA: Record<NivelPrioridad, string> = {
  CRITICO: "Crítica",
  ALTO: "Alta",
  MEDIO: "Media",
  INFORMATIVO: "Informativa",
};

export function prioridadCalculada(nivel: string): string {
  return nivel in PRIORIDAD_CALCULADA ? PRIORIDAD_CALCULADA[nivel as NivelPrioridad] : nivel;
}

/** De mayor a menor gravedad: el orden en que se listan filtros y leyendas. */
export const ORDEN_PRIORIDAD: readonly NivelPrioridad[] = ["CRITICO", "ALTO", "MEDIO", "INFORMATIVO"];

/** Acepta un string cualquiera (viene de la BD o de un JSON) sin lanzar: devuelve el original si no lo conoce. */
export function etiquetaPrioridad(nivel: string): string {
  return nivel in ETIQUETA_PRIORIDAD ? ETIQUETA_PRIORIDAD[nivel as NivelPrioridad] : nivel;
}

export function descripcionPrioridad(nivel: string): string {
  return nivel in PRIORIDAD_HUMANA ? PRIORIDAD_HUMANA[nivel as NivelPrioridad] : nivel;
}

/** Verbos y sustantivos del flujo de coordinación. */
export const TERMINOS = {
  tomarCaso: "Tomar caso",
  hiloMediado: "Hilo mediado",
  seguimiento: "Seguimiento",
  coordinador: "Coordinador",
} as const;

/* ------------------------------------------------------------------------------------------
 * T1.5 — Glosario ampliado y lista negra de jerga (solo se AÑADE; lo de arriba no cambia).
 *
 * Idea: un concepto técnico se escribe distinto según quién lo lee. La persona afectada nunca
 * ve la palabra técnica; el coordinador sí, porque la usa para trabajar. Tuteo, frases cortas,
 * sin promesas de tiempo.
 * ---------------------------------------------------------------------------------------- */

/** Quién lee la pantalla. Cada audiencia tiene su propio texto para el mismo concepto. */
export type AudienciaGlosario = "personaAfectada" | "voluntario" | "coordinador";

export interface EntradaGlosario {
  /** Nombre interno (código, informes). Nunca se muestra a la persona afectada. */
  readonly interno: string;
  /** Texto en pantalla por audiencia. `null` = ese concepto no aparece en esa pantalla. */
  readonly pantalla: Readonly<Record<AudienciaGlosario, string | null>>;
  /** Definición en una o dos frases, para el texto de ayuda ("¿Qué es esto?"). Sin jerga. */
  readonly definicion: string;
}

/** Fuente de verdad de los términos marcados como técnicos. La clave es estable; el texto, no. */
export const GLOSARIO_TECNICO = {
  kAnonimato: {
    interno: "k-anonimato (K=5)",
    pantalla: {
      personaAfectada: "El mapa solo muestra zonas con varias familias, nunca una casa.",
      voluntario: "El mapa solo muestra zonas con varias familias, nunca una casa.",
      coordinador: "Zona visible: 5 casos o más",
    },
    definicion:
      "Una zona solo aparece en el mapa si tiene al menos 5 casos. Así nadie puede saber en qué casa vive quien pidió ayuda.",
  },
  hiloMediado: {
    interno: "hilo mediado (relay)",
    pantalla: {
      personaAfectada: "Conversación segura: tu teléfono no se comparte.",
      voluntario: "Hablar con la persona sin ver su teléfono",
      coordinador: TERMINOS.hiloMediado,
    },
    definicion:
      "Una conversación que pasa por Puente. Quien ayuda y quien pidió ayuda se escriben sin ver el número del otro.",
  },
  reclamo: {
    interno: "reclamar / reclamo",
    pantalla: {
      personaAfectada: null,
      voluntario: "Encargarme de este caso",
      coordinador: TERMINOS.tomarCaso,
    },
    definicion: "Decir 'yo me encargo de este caso' para que otra persona no lo repita.",
  },
  triage: {
    interno: "triage / triaje",
    pantalla: {
      personaAfectada: "Revisamos qué es lo más urgente.",
      voluntario: null,
      coordinador: "Prioridad",
    },
    definicion: "Ordenar los casos para ver cuáles necesitan atención primero.",
  },
  datosDeContacto: {
    interno: "PII / contacto",
    pantalla: {
      personaAfectada: "Tus datos de contacto",
      voluntario: null,
      coordinador: "Contacto (auditado)",
    },
    definicion: "Tu nombre, tu teléfono y tu dirección. Solo los ve quien necesita contactarte, y queda registro de quién los vio.",
  },
  tokenSeguimiento: {
    interno: "token de seguimiento",
    pantalla: {
      personaAfectada: "Tu enlace privado",
      voluntario: null,
      coordinador: null,
    },
    definicion: "Un enlace que solo tienes tú. Con él ves cómo va tu solicitud, sin crear cuenta ni contraseña.",
  },
  caducidadDeDatos: {
    interno: "caducaPiiAt",
    pantalla: {
      personaAfectada: "Borramos tus datos de contacto a los {n} días.",
      voluntario: null,
      coordinador: null,
    },
    definicion: "Pasado ese plazo, Puente borra tu teléfono y tu dirección. El caso queda sin datos personales.",
  },
} as const satisfies Record<string, EntradaGlosario>;

export type ClaveGlosario = keyof typeof GLOSARIO_TECNICO;

/** Texto que ve cada audiencia para un concepto, o `null` si ese concepto no va en su pantalla. */
export function textoParaAudiencia(clave: ClaveGlosario, audiencia: AudienciaGlosario): string | null {
  return GLOSARIO_TECNICO[clave].pantalla[audiencia];
}

/**
 * Palabras que NO pueden aparecer en pantallas de persona afectada. Se buscan como palabra
 * completa (no dentro de otra) y sin distinguir mayúsculas ni tildes.
 */
export const JERGA_PROHIBIDA: readonly string[] = [
  "k-anonimato",
  "anonimato",
  "pii",
  "triage",
  "triaje",
  "token",
  "reclamo",
  "reclamos",
  "reclamar",
  "payload",
  "idempotente",
  "endpoint",
  "hilo mediado",
  "relay",
  "api",
  "cookie",
  "backend",
  "geolocalización",
  "coordenadas",
];

/**
 * Frases que prometen rescate o tiempos. Puente no rescata y no sabe cuándo llegará alguien:
 * prometerlo puede hacer que una familia espere en vez de buscar ayuda por otro lado.
 */
export const PROMESAS_PROHIBIDAS: readonly string[] = [
  "pronto llegará",
  "pronto llegara",
  "en camino",
  "a salvo",
  "garantizamos",
  "te rescatamos",
  "ayuda en camino",
  // Variantes que un redactor con prisa escribiría. Todas prometen respuesta o tiempo que Puente
  // no controla; el test de superficies las busca en todo el texto visible.
  "se atendera lo antes posible",
  "lo antes posible",
  "ya vamos",
  "ya vamos para alla",
  "vamos para alla",
  "llegaremos",
  "te rescataremos",
  "te vamos a rescatar",
  "rescataremos",
  "van en camino",
  "va en camino",
  "estamos en camino",
  "pronto estaras a salvo",
  "ayuda llegara",
  "la ayuda llega",
  "te sacaremos",
  "te garantizamos",
];

const quitarTildes = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const escaparRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Palabra completa: sin letras ni dígitos pegados a ambos lados (así "api" no salta en "capital"). */
function aparece(textoNormalizado: string, termino: string): boolean {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escaparRegex(quitarTildes(termino))}(?![\\p{L}\\p{N}])`, "u");
  return re.test(textoNormalizado);
}

/** Devuelve las palabras de jerga y promesas prohibidas que contiene un texto (vacío = limpio). */
export function encontrarJerga(texto: string): string[] {
  const normalizado = quitarTildes(texto);
  return [...JERGA_PROHIBIDA, ...PROMESAS_PROHIBIDAS].filter((t) => aparece(normalizado, t));
}

/** Frases de más de `maximo` palabras: para revisar la lectura fácil de un texto. */
export function frasesLargas(texto: string, maximo = 18): string[] {
  return texto
    .split(/(?<=[.!?…])\s+/)
    .filter((f) => f.trim().split(/\s+/).length > maximo);
}
