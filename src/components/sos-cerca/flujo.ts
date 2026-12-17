/**
 * Lógica pura del flujo /sos/cerca (T10.12): qué paso se ve y qué consejos van en cuál.
 *
 * Vive fuera del componente para poder probar sin navegador las dos promesas que importan:
 *  - respondiendo "hay peligro" en B0 el flujo se DETIENE y no muestra ningún paso de ayuda;
 *  - los consejos solo llegan ya filtrados por el resolver; aquí solo se reparten por etapa.
 */
import type { ConsejoMostrable } from "@/content/guias/resolver";
import type { RespuestaHeridos } from "@/content/atrapado/plantillas-sms";

export type Paso = "modo" | "b0" | "alejate" | "b1" | "b2" | "b3" | "b4" | "remoto";

/** Pasos de ayuda: ninguno puede verse después de un "sí hay peligro" ni antes de contestar B0. */
export const PASOS_DE_AYUDA: readonly Paso[] = ["b1", "b2", "b3", "b4"];

export type Accion =
  | { tipo: "elegir-modo"; modo: "presente" | "remoto" }
  | { tipo: "responder-b0"; hayPeligro: boolean }
  | { tipo: "siguiente" }
  | { tipo: "anterior" }
  | { tipo: "reiniciar" };

const SECUENCIA_AYUDA: readonly Paso[] = ["b1", "b2", "b3", "b4"];

/** Transición entre pasos. Cualquier acción que no aplique al paso actual lo deja igual. */
export function reducirPaso(paso: Paso, accion: Accion): Paso {
  switch (accion.tipo) {
    case "elegir-modo":
      return paso === "modo" ? (accion.modo === "remoto" ? "remoto" : "b0") : paso;
    case "responder-b0":
      return paso === "b0" ? (accion.hayPeligro ? "alejate" : "b1") : paso;
    case "siguiente": {
      const i = SECUENCIA_AYUDA.indexOf(paso);
      return i >= 0 && i < SECUENCIA_AYUDA.length - 1 ? SECUENCIA_AYUDA[i + 1] : paso;
    }
    case "anterior": {
      const i = SECUENCIA_AYUDA.indexOf(paso);
      return i > 0 ? SECUENCIA_AYUDA[i - 1] : paso === "b1" ? "b0" : paso;
    }
    case "reiniciar":
      return "modo";
  }
}

export const esPasoDeAyuda = (paso: Paso) => PASOS_DE_AYUDA.includes(paso);

// ── Consejos por etapa ───────────────────────────────────────────────────────────────────

/** Id del consejo que va primero y con más peso en B2 (13 §1.3). */
export const ID_NO_SACARLA = "sismo.ayudar.no-sacarla";
/** Id del consejo de B4: lo que se hace cuando ya llegaron los equipos. */
export const ID_CUANDO_LLEGUEN = "sismo.ayudar.cuando-lleguen";
/**
 * "Primero tu seguridad" ya lo cubre B0 con texto fijo; mostrarlo otra vez en B2 duplicaría la
 * fuente de verdad (dos textos para lo mismo). Se omite de B2.
 */
export const ID_PRIMERO_TU_SEGURIDAD = "sismo.ayudar.primero-tu-seguridad";

export interface ConsejosPorEtapa {
  /** Etapa B2, con "no intentes sacarla" siempre primero si está publicado. */
  mientrasLlega: ConsejoMostrable[];
  /** Etapa B4. */
  cuandoLleguen: ConsejoMostrable[];
}

export function repartirConsejos(consejos: readonly ConsejoMostrable[]): ConsejosPorEtapa {
  const resto = consejos.filter((c) => c.id !== ID_CUANDO_LLEGUEN && c.id !== ID_PRIMERO_TU_SEGURIDAD);
  const noSacarla = resto.filter((c) => c.id === ID_NO_SACARLA);
  return {
    mientrasLlega: [...noSacarla, ...resto.filter((c) => c.id !== ID_NO_SACARLA)],
    cuandoLleguen: consejos.filter((c) => c.id === ID_CUANDO_LLEGUEN),
  };
}

// ── Datos que reúne quien ayuda (nada se guarda: viven en memoria de la pantalla) ────────

export interface DatosCerca {
  personas?: string;
  heridos?: RespuestaHeridos;
  peligros: string[];
  responde?: string;
  referencia: string;
  municipio: string;
}

export const DATOS_VACIOS: DatosCerca = { peligros: [], referencia: "", municipio: "" };

/** Chip de personas ("1".."4", "5+", "no-se") al formato que espera la plantilla del SMS. */
export function personasParaSms(id: string | undefined): number | "5+" | undefined {
  if (id === "5+") return "5+";
  const n = Number(id);
  return id !== undefined && Number.isInteger(n) && n > 0 ? n : undefined;
}
