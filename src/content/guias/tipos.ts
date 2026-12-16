/**
 * Modelo de contenido de consejos de seguridad y sus firmas (T10.4; informes 10b §6 y 09 §8, 13 T10.4).
 *
 * Principio: un consejo es un DATO con evidencia (como el número de emergencia en
 * `src/content/emergencia/`). Si es de seguridad vital, no se muestra por haberlo redactado bien:
 * se muestra solo si lo firmaron personas (ver `revisiones.ts`) y la fuente es primaria y de la
 * lista blanca (ver `fuentes.ts`). Sin firma queda en borrador y NO se renderiza.
 *
 * Este archivo solo declara tipos y constantes de datos. La lógica vive en `resolver.ts`.
 */
import type { TipoIncidente } from "@/core/domain/enums";

/**
 * Amenaza = un id de `TIPOS_INCIDENTE` (decisión C1 de 13). Una sola fuente de verdad: cuando
 * la migración M3a añada tipos, los consejos podrán usarlos sin tocar este archivo.
 * "Atrapado" NO es una amenaza: es una situación y se modela con `fase`.
 */
export type Amenaza = TipoIncidente;

export const FASES_CONSEJO = [
  "antes",
  "durante",
  "despues",
  /** La persona está atrapada o enterrada (modo A del SOS). */
  "atrapado",
  /** Hay alguien atrapado cerca (modo B del SOS). */
  "ayudar-a-atrapado",
] as const;
export type FaseConsejo = (typeof FASES_CONSEJO)[number];

/** Fases en las que una equivocación puede costar la vida de quien lee: exigen firma legal además. */
export const FASES_DE_ATRAPAMIENTO: readonly FaseConsejo[] = ["atrapado", "ayudar-a-atrapado"];

export const PRIORIDADES = ["VIDA", "SEGURIDAD", "COMODIDAD"] as const;
export type Prioridad = (typeof PRIORIDADES)[number];

/** A y B son publicables; C y D nunca (invariante 3 de 10b §6.4). */
export const CERTEZAS = ["A", "B", "C", "D"] as const;
export type Certeza = (typeof CERTEZAS)[number];
export const CERTEZAS_PUBLICABLES: readonly Certeza[] = ["A", "B"];

/**
 * borrador / en_revision: no se muestran.
 * publicada: firmada por personas (invariante 2).
 * publicada_provisional: EXCEPCIÓN aprobada (D-13-3) SOLO para la tarjeta mínima de la fase
 *   "atrapado" con líneas de la UNGRD (págs. 40-41). Se muestra rotulada "sin firma de experto".
 * retirada: nunca se borra (REGLA #6.0); queda con motivo.
 */
export const ESTADOS_CONSEJO = [
  "borrador",
  "en_revision",
  "publicada",
  "publicada_provisional",
  "retirada",
] as const;
export type EstadoConsejo = (typeof ESTADOS_CONSEJO)[number];

/**
 * Bloqueos de 09 §8: el texto existe pero espera a un experto. Con cualquier bloqueo el consejo
 * NO se renderiza, aunque diga `publicada` (defensa en profundidad).
 */
export const BLOQUEOS = ["MEDICO", "JURIDICO", "EXPERTO_ACUATICO"] as const;
export type Bloqueo = (typeof BLOQUEOS)[number];

export type IdiomaGuia = "es" | "en";

export interface FuenteRef {
  fuenteId: string;
  /** Paráfrasis ubicable dentro de la fuente (página, sección). */
  fragmento?: string;
}

export interface Fuente {
  /** Estable y único, p. ej. "F-UNGRD-01". */
  id: string;
  entidad: string;
  titulo: string;
  /** https obligatorio; el host debe estar en la lista blanca. */
  url: string;
  tipo: "primaria" | "secundaria";
  /** ISO 3166-1 alfa-2 del país que emite la fuente. */
  paisEmisor: string;
  /** AAAA-MM-DD */
  fechaDocumento?: string;
  /** AAAA-MM-DD, obligatoria: sin fecha de consulta no hay evidencia. */
  fechaConsulta: string;
  /** Copia (Wayback o propia) para cuando la URL muera. */
  snapshotUrl?: string;
  sha256?: string;
}

export interface CondicionesConsejo {
  construccion?: "sismorresistente" | "informal";
  costa?: boolean;
  vehiculo?: boolean;
}

export interface TextoLocalizado {
  es: string;
  en?: string;
}

export interface Consejo {
  /** Estable ("sismo.durante.no-correr"); NUNCA se reutiliza, ni retirado. */
  id: string;
  amenaza: Amenaza;
  fase: FaseConsejo;
  prioridad: Prioridad;
  /** Dentro de (amenaza, fase). Los VIDA van siempre antes, sin importar este número. */
  orden: number;
  /** País ISO-2 o "global"; `regiones` = códigos DANE para consejos que solo valen en una zona. */
  ambito: { pais: string; regiones?: string[] };
  /** Si se declara una condición y el contexto no la confirma, el consejo NO se muestra. */
  condiciones?: CondicionesConsejo;
  /** Placeholders permitidos: ver `PLACEHOLDERS_PERMITIDOS`. Nunca números literales. */
  texto: TextoLocalizado;
  /** Para la tarjeta SOS; máx. `MAX_CARACTERES_TEXTO_CORTO`. */
  textoCorto?: TextoLocalizado;
  fuentes: FuenteRef[];
  certeza: Certeza;
  /** true si el consejo cambia según el país (autoridades, números, construcción). */
  dependePais: boolean;
  bloqueos: Bloqueo[];
  /** Nota cuando 2 fuentes se contradicen y se dejó sin resolver (campo `nota_conflicto` de 10b). */
  notaConflicto?: string;
  /** Sube con cada cambio de texto: invalida las firmas (el hash ya no coincide). */
  version: number;
  estado: EstadoConsejo;
  /** AAAA-MM-DD */
  vigenteDesde: string;
  /** AAAA-MM-DD */
  proximaRevision: string;
  /** Id del consejo global al que este sustituye en su país. */
  reemplazaA?: string;
  retiradoMotivo?: string;
}

export const ROLES_REVISION = ["contenido", "idioma-es", "idioma-en", "fuentes", "legal"] as const;
export type RolRevision = (typeof ROLES_REVISION)[number];

/** Firma de una persona. Append-only: nunca se edita ni se borra una entrada. */
export interface Revision {
  consejoId: string;
  /** Versión del consejo que se revisó. */
  version: number;
  rol: RolRevision;
  revisor: string;
  organizacion?: string;
  /** AAAA-MM-DD */
  fecha: string;
  resultado: "aprobado" | "cambios" | "rechazado";
  /** sha256 de `hashDelTexto(consejo.texto, consejo.textoCorto)` revisado. */
  hashTexto: string;
  nota?: string;
}

// ── Constantes de política (una sola fuente de verdad; los tests las consumen) ──────────

/** Plazo máximo entre `vigenteDesde` y `proximaRevision` (10b §6.2). */
export const MESES_REVISION_POR_PRIORIDAD: Record<Prioridad, number> = {
  VIDA: 6,
  SEGURIDAD: 12,
  COMODIDAD: 18,
};

export const MAX_CARACTERES_TEXTO_CORTO = 90;
export const MIN_CONSEJOS_POR_GRUPO = 5;
export const MAX_CONSEJOS_POR_GRUPO = 8;

/** Únicos marcadores admitidos en `texto`: se resuelven desde un registro, nunca se escriben a mano. */
export const PLACEHOLDERS_PERMITIDOS = ["NUMERO_EMERGENCIA", "ENTIDAD_SISMOLOGICA"] as const;
export type Placeholder = (typeof PLACEHOLDERS_PERMITIDOS)[number];

export const AVISO_PENDIENTE_REVISION = "Pendiente de revisión por un experto";
export const AVISO_NO_OFICIAL_DEL_PAIS =
  "Esta guía no es oficial de tu país. En caso de duda, sigue a la autoridad local.";
export const AVISO_PROVISIONAL_SIN_FIRMA =
  "Texto provisional tomado de la UNGRD; aún sin firma de un experto.";
export const AVISO_IDIOMA_SIN_FIRMA = "Este consejo aún no está revisado en inglés; se muestra en español.";

/**
 * Frases que NUNCA pueden aparecer en un consejo (09 §8.3 + 10b §6.4 #6 + juez 14 (a)1). Cada
 * entrada es un patrón y una razón, para que un test que falla diga POR QUÉ.
 * Se prefiere bloquear de más: un falso positivo se reescribe; una promesa falsa mata.
 * `\p{L}` evita que "bebe" case dentro de "bebé" (el \b de JS no entiende tildes).
 */
export const FRASES_PROHIBIDAS: ReadonlyArray<{ patron: RegExp; razon: string }> = [
  { patron: /ayuda\s+en\s+camino|help\s+is\s+(on\s+the\s+way|coming)/iu, razon: "promete ayuda" },
  { patron: /\bya\s+vienen\b/iu, razon: "promete ayuda" },
  { patron: /te\s+(van\s+a\s+)?rescat(ar[áa]n|ar|an)(?![\p{L}])|rescue\s+is\s+coming/iu, razon: "promete rescate" },
  { patron: /\bllegar[áa]n?\b/iu, razon: "promete llegada" },
  { patron: /garantiz/iu, razon: "garantiza un resultado" },
  { patron: /est[áa]s\s+a\s+salvo|you\s+are\s+safe/iu, razon: "da falsa seguridad" },
  { patron: /(?<![\p{L}])aguanta(?![\p{L}])/iu, razon: "da falsa expectativa" },
  { patron: /est(ar[áa]s|[áa]s)\s+bien|you\s+will\s+be\s+(fine|ok)/iu, razon: "da falsa expectativa" },
  { patron: /no\s+te\s+muevas|moverte\s+puede\s+derrumbar/iu, razon: "inmovilidad sin matiz (09 C-A9, juez 14)" },
  { patron: /(?<![\p{L}])(bebe|beber|toma\s+agua|drink\s+water)(?![\p{L}])/iu, razon: "consejo médico sin fuente (C3)" },
  { patron: /torniquete|tourniquet/iu, razon: "consejo médico bloqueado (C4)" },
  { patron: /modo\s+avi[óo]n|airplane\s+mode/iu, razon: "corta la radio del SMS (C8)" },
  { patron: /pinta\s+una\s+v(?![\p{L}])/iu, razon: "símbolos INSARAG: solo para rescatistas" },
  { patron: /(?<![\p{L}\p{N}])[LD]-/u, razon: "símbolos INSARAG: solo para rescatistas" },
  { patron: /(?<![\p{L}])supervivencia\s+.*\d|(?<![\p{L}])ventana\s+de\s+\d+/iu, razon: "cifra de supervivencia" },
  {
    patron: /\b(en|dentro\s+de|tienes|quedan|primeras?)\s+(\d+|un|una|dos|tres|cuatro|cinco|diez|quince|veinte|treinta)\s+(horas?|minutos?|d[íi]as?|hours?|minutes?|days?)\b/iu,
    razon: "promesa o cifra de tiempo",
  },
];

/**
 * Cifras de tiempo en cualquier forma, prohibidas SOLO en las fases de atrapamiento: ahí un número
 * de horas se lee como "cuánto aguanto". En otras fases (p. ej. hervir agua) un tiempo es un
 * procedimiento, no una promesa.
 */
export const TIEMPO_EN_ATRAPAMIENTO = /\d+\s*(h|horas?|min|minutos?|d[íi]as?|hours?|minutes?)\b/iu;
