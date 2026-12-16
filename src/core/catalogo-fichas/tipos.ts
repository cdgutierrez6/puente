import type { CategoriaNecesidad, FlagsVulnerabilidad, NivelUrgencia, TipoIncidente } from "../domain/enums";

/**
 * Tipos del catálogo de fichas "¿Qué necesitas?" (RFC T10.5; fuente: 12b §5).
 * PURO: sin React, sin red, sin base de datos. Las pantallas lo consumen; no al revés.
 *
 * Idea central (opción A de 12b §9.2): cada ficha apunta a UNA de las 8 `CategoriaNecesidad`
 * que ya existen. Así el API, el triaje, el matching y el mapa siguen igual (REGLA #6.0: solo
 * añadir) y lo nuevo (evacuar, animales, niño solo...) se expresa como refinamiento.
 */

/** Códigos estables de ficha. Se guardarán como texto (`ficha String?`), por eso son ASCII. */
export const CODIGOS_FICHA = [
  "ATRAPADO",
  "HERIDOS",
  "ENFERMO_GRAVE",
  "MEDICINAS",
  "EMBARAZO_BEBE",
  "BROTE",
  "AGUA",
  "COMIDA",
  "COMIDA_BEBE",
  "SUSTENTO",
  "REFUGIO",
  "COBIJAS_ABRIGO",
  "CASA_DANADA",
  "HIGIENE",
  "MASCARILLAS",
  "COMUNICAR",
  "SALIR",
  "AYUDA_MOVILIDAD",
  "AYUDA_SENSORIAL",
  "ANIMALES",
  "NINO_SOLO",
  "RIESGO_PROTECCION",
  "APOYO_EMOCIONAL",
  "LIMPIEZA",
  "BUSCO_PERSONA",
  "OTRA_COSA",
] as const;
export type CodigoFicha = (typeof CODIGOS_FICHA)[number];

/** Clúster humanitario (IASC). Solo etiqueta de exportación para ONG: la persona nunca lo ve. */
export type ClusterHumanitario =
  | "Busqueda y rescate"
  | "Salud"
  | "Salud / Nutricion"
  | "WASH"
  | "Seguridad alimentaria"
  | "Nutricion"
  | "Seguridad alimentaria / Recuperacion temprana"
  | "Refugio / CCCM"
  | "Refugio"
  | "Salud / WASH"
  | "Telecomunicaciones de emergencia"
  | "Logistica"
  | "Proteccion"
  | "Recuperacion temprana";

/**
 * Pregunta de respuesta CERRADA (12b §5.4). No existe un tipo "texto libre" a propósito:
 * el dato de salud/discapacidad es funcional ("qué necesita"), nunca un diagnóstico (invariante 11).
 */
export interface SubPregunta {
  readonly id: string;
  readonly pregunta: string;
  readonly opciones: readonly { readonly id: string; readonly etiqueta: string }[];
}

interface FichaBase {
  readonly codigo: CodigoFicha;
  /** Texto del botón. En las 8 heredadas es IDÉNTICO al de v1 (`FICHA_POR_CATEGORIA`). */
  readonly etiqueta: string;
  /** Redacción alternativa más clara, solo en 2 heredadas (decisión de UX pendiente). */
  readonly etiquetaClara?: string;
  /** Nombre de ícono. `iconoNuevo` = hay que dibujarlo; si no, ya existe en `ui/iconos`. */
  readonly icono: string;
  readonly iconoNuevo?: true;
  readonly cluster: ClusterHumanitario | null;
  /** Banderas de vulnerabilidad que esta ficha enciende (como lo haría el texto de v1). */
  readonly activaBanderas: readonly (keyof FlagsVulnerabilidad)[];
  readonly subPreguntas?: readonly SubPregunta[];
  /** Solo se ofrece en esta fase del incidente (LIMPIEZA: solo RECUPERACION). */
  readonly soloFase?: "RECUPERACION";
  /** Nota de diseño para quien mantenga la ficha. No se muestra. */
  readonly nota?: string;
}

/** Ficha que crea un Caso: tiene padre, frase y urgencia mínima. */
export interface FichaConCaso extends FichaBase {
  readonly creaCaso: true;
  readonly padre: CategoriaNecesidad;
  /**
   * Frase que `componerTexto` añade al texto. En las 8 heredadas es IDÉNTICA a v1. Sin teléfono,
   * sin dirección, sin promesas.
   */
  readonly frase: string;
  /**
   * Lo que se le da a `motorReglas` para clasificar. Es `frase` salvo que el léxico de
   * `reglas.ts` no reconozca la frase v1 (caso de "atención médica"): entonces AÑADE palabras
   * al final, nunca quita (garantía 3 de `componerTexto`: el score no baja).
   */
  readonly fraseTriaje: string;
  /** La urgencia del caso nunca baja de aquí. `null` = no fuerza nada. */
  readonly urgenciaMinima: NivelUrgencia | null;
}

/** Ficha que NO crea Caso: redirige (buscar a una persona). */
export interface FichaSinCaso extends FichaBase {
  readonly creaCaso: false;
  readonly redirigeA: "BUSCAR_PERSONA";
}

export type Ficha = FichaConCaso | FichaSinCaso;

/** Cuánto se ve una ficha para una amenaza. Ausente en la matriz = no se ofrece. */
export type Visibilidad = "visible" | "ver_mas";

/** Cómo transcurre una amenaza en el tiempo. Se DERIVA en código; nunca se guarda (12b §3.2). */
export const PERFILES_TEMPORALES = ["SUBITO", "ANUNCIADO", "LENTO"] as const;
export type PerfilTemporal = (typeof PERFILES_TEMPORALES)[number];

/**
 * Tipos de amenaza que la migración M3a (T10.7) añadirá a `TipoIncidente`. Se listan aquí para
 * poder armar la matriz YA, sin esperar el schema. Cuando T10.7 los añada al enum, la unión
 * `AmenazaId` los deduplica sola y esta lista se puede dejar (o borrar en esa tarea).
 * Nombres: decisión C1 del RFC 13 (los de 08).
 */
export const AMENAZAS_PROPUESTAS = [
  "TSUNAMI",
  "AVENIDA_TORRENCIAL",
  "ERUPCION_VOLCANICA",
  "CICLON_TROPICAL",
  "INCENDIO_FORESTAL",
  "TORMENTA_SEVERA",
  "SEQUIA",
  "OLA_DE_CALOR",
  "OLA_DE_FRIO",
  "AVALANCHA_NIEVE",
] as const;
export type AmenazaPropuesta = (typeof AMENAZAS_PROPUESTAS)[number];

/** Toda amenaza que el catálogo debe cubrir: las del enum de hoy + las propuestas. */
export type AmenazaId = TipoIncidente | AmenazaPropuesta;
