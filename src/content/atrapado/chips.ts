/**
 * Chips (botones de un toque) del modo atrapado y su relación con los consejos. T10.9; 09 §6.2, §6.4.
 *
 * Qué resuelve: "¿dónde estás?" decide QUÉ consejos extra se piden al resolver. Los consejos siguen
 * pasando por `resolverConsejos`; aquí solo se dice qué ids corresponden a cada escenario.
 *
 * Juez 14 (a.4): "En un vehículo" NO basta. Bajo escombros y en el agua tienen consejos distintos,
 * así que lleva una SEGUNDA pregunta. El caso agua está BLOQUEADO (fuentes contradictorias): muestra
 * solo "llama al número local". Lodo, tierra o nieve: no hay guía oficial verificada, se dice tal cual.
 */

export interface Chip {
  id: string;
  etiqueta: string;
}

export const ESCENARIOS = [
  { id: "escombros", etiqueta: "Entre escombros" },
  { id: "encerrado", etiqueta: "Encerrado/a, sin estar atrapado/a" },
  { id: "vehiculo", etiqueta: "En un vehículo" },
  { id: "agua", etiqueta: "Por el agua (inundación)" },
  { id: "lodo-nieve", etiqueta: "Lodo, tierra o nieve" },
] as const satisfies readonly Chip[];
export type EscenarioId = (typeof ESCENARIOS)[number]["id"];

/** Segunda pregunta de "En un vehículo". */
export const PREGUNTA_VEHICULO = "¿Dónde está el vehículo?";
export const OPCIONES_VEHICULO = [
  { id: "bajo-escombros", etiqueta: "Bajo escombros" },
  { id: "en-el-agua", etiqueta: "En el agua" },
] as const satisfies readonly Chip[];
export type SubescenarioVehiculo = (typeof OPCIONES_VEHICULO)[number]["id"];

/** Cuando no se muestran consejos: solo llamar. `{NUMERO_EMERGENCIA}` lo resuelve el registro de números. */
export const TEXTO_SOLO_LLAMAR = "Para este caso no mostramos consejos específicos. Llama al {NUMERO_EMERGENCIA} y di dónde estás.";

/** C-A14: la honestidad de no rellenar con consejos de prensa (09 §0 #2). No es un consejo: no da instrucciones. */
export const TEXTO_SIN_GUIA_OFICIAL =
  "En lodo, tierra o nieve no encontramos una guía oficial específica para pedir ayuda. Llama al {NUMERO_EMERGENCIA} y comparte tu ubicación con alguien de confianza.";

export type GuiaDeEscenario =
  /** Pedir estos ids al resolver; si ninguno se puede mostrar, caer a `respaldo`. */
  | { tipo: "consejos"; ids: readonly string[]; respaldo: string }
  | { tipo: "preguntar"; pregunta: string; opciones: readonly Chip[] }
  | { tipo: "solo-llamar"; texto: string };

const COMUNES_ESCOMBROS = [
  "sismo.atrapado.aviso-gas",
  "sismo.atrapado.golpes-tres-veces",
  "sismo.atrapado.silencio-entre-golpes",
  "sismo.atrapado.linterna",
  "sismo.atrapado.presion-herida",
  "sismo.atrapado.llamar-y-texto",
  "sismo.atrapado.movimiento-lento",
] as const;

/**
 * Qué mostrar para el escenario elegido, además de la tarjeta mínima (que va siempre).
 * Función pura: la UI no decide nada, solo pregunta aquí.
 */
export function guiaDeEscenario(escenario: EscenarioId, vehiculo?: SubescenarioVehiculo): GuiaDeEscenario {
  switch (escenario) {
    case "escombros":
      return { tipo: "consejos", ids: COMUNES_ESCOMBROS, respaldo: TEXTO_SOLO_LLAMAR };
    case "encerrado":
      return {
        tipo: "consejos",
        ids: ["sismo.atrapado.encerrado-sin-armarios", ...COMUNES_ESCOMBROS],
        respaldo: TEXTO_SOLO_LLAMAR,
      };
    case "vehiculo":
      if (vehiculo === undefined) return { tipo: "preguntar", pregunta: PREGUNTA_VEHICULO, opciones: OPCIONES_VEHICULO };
      // El caso agua está BLOQUEADO (EXPERTO_ACUATICO): nunca se piden sus consejos.
      if (vehiculo === "en-el-agua") return { tipo: "solo-llamar", texto: TEXTO_SOLO_LLAMAR };
      return { tipo: "consejos", ids: ["sismo.atrapado.vehiculo-escombros", "sismo.atrapado.aviso-gas"], respaldo: TEXTO_SOLO_LLAMAR };
    case "agua":
      return { tipo: "consejos", ids: ["inundacion.atrapado.edificio-piso-alto"], respaldo: TEXTO_SOLO_LLAMAR };
    case "lodo-nieve":
      return { tipo: "solo-llamar", texto: TEXTO_SIN_GUIA_OFICIAL };
  }
}

// ── Datos opcionales de la ficha (A2) y del modo "cerca" (B) ─────────────────────────────

export const CHIPS_PERSONAS = [
  { id: "1", etiqueta: "1" },
  { id: "2", etiqueta: "2" },
  { id: "3", etiqueta: "3" },
  { id: "4", etiqueta: "4" },
  { id: "5+", etiqueta: "5 o más" },
  { id: "no-se", etiqueta: "No sé" },
] as const satisfies readonly Chip[];

export const CHIPS_HERIDOS = [
  { id: "si", etiqueta: "Sí" },
  { id: "no", etiqueta: "No" },
  { id: "no-se", etiqueta: "No sé" },
] as const satisfies readonly Chip[];

export const CHIPS_PELIGROS = [
  { id: "gas", etiqueta: "Olor a gas" },
  { id: "agua-subiendo", etiqueta: "Agua subiendo" },
  { id: "humo", etiqueta: "Fuego o humo" },
  { id: "estructura", etiqueta: "La estructura se mueve" },
  { id: "cables", etiqueta: "Cables caídos" },
] as const satisfies readonly Chip[];

/** Solo modo "cerca" (B): ¿la persona atrapada responde? Orienta la búsqueda; no cambia ningún consejo. */
export const CHIPS_RESPONDE = [
  { id: "responde", etiqueta: "Responde" },
  { id: "golpea", etiqueta: "Golpea o hace ruido" },
  { id: "no-responde", etiqueta: "No responde" },
  { id: "no-se", etiqueta: "No sé" },
] as const satisfies readonly Chip[];

export const TODOS_LOS_CHIPS: readonly Chip[] = [
  ...ESCENARIOS,
  ...OPCIONES_VEHICULO,
  ...CHIPS_PERSONAS,
  ...CHIPS_HERIDOS,
  ...CHIPS_PELIGROS,
  ...CHIPS_RESPONDE,
];
