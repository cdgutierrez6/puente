/**
 * Textos fijos de /sos: UNA fuente de verdad para la pantalla y para los tests de Do No Harm.
 *
 * Reglas que los tests vigilan (informe 02 e invariantes del juez):
 *  - nada promete rescate, tiempos ni "ayuda en camino";
 *  - sin jerga (glosario) y sin patrocinio ni donaciones;
 *  - se dice sin rodeos que aquí no se registra nada.
 *
 * Nota: el plan pide el aviso "no garantizamos respuesta". La lista de promesas prohibidas del
 * glosario veta la palabra "garantizamos", así que se dice con otras palabras y el mismo sentido.
 */
import { etiquetaDeLugar } from "../../content/emergencia/nombre-pais";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import type { MotivoSinUbicacion } from "@/lib/geoloc";

export const TITULO_SOS = "¿Estás en peligro ahora?";

export const TEXTO_NO_REEMPLAZA = "Puente no reemplaza la línea de emergencias.";
export const TEXTO_SIN_RESPUESTA_ASEGURADA = "Puente no puede asegurar que alguien te responda.";
export const TEXTO_SIN_AVISOS =
  "Puente todavía no recibe avisos de peligro desde esta página. Por eso la llamada va primero.";
export const TEXTO_NADA_SE_GUARDA =
  "En esta página no se guarda nada y Puente no recibe tu ubicación. Solo se comparte con la persona que tú elijas.";

/**
 * Aviso para quien comparte su ubicación: el mensaje sale de Puente (SMS, WhatsApp u otra app) y
 * desde ese momento Puente no controla quién lo ve ni dónde se guarda. Debe mostrarse junto a los
 * botones de compartir (lo muestra CompartirUbicacion.tsx).
 */
export const TEXTO_ENLACE_SALE_DE_PUENTE =
  "Al enviar el mensaje, sale de Puente. Puente no controla quién más lo ve ni cuánto tiempo queda guardado. Envíalo solo a personas de confianza.";

export const TEXTO_OTRA_NECESIDAD = "¿No es una emergencia, sino que necesitas agua, comida o un lugar donde quedarte?";
export const ENLACE_OTRA_NECESIDAD = { href: "/solicitar", texto: "Pedir ayuda a Puente" } as const;

export const ENLACE_CAMBIAR_PAIS = "¿No estás en Colombia? Cambiar";
/** Con un país ya elegido, preguntar "¿No estás en Colombia?" sobra: se dice cuál manda. */
export function textoCambiarPais(pais: string): string {
  return pais === "CO" ? ENLACE_CAMBIAR_PAIS : `Números ${etiquetaDeLugar(pais)}. Cambiar de país`;
}
export { ANCLA_FUERA_DE_COLOMBIA } from "../../content/emergencia/cambiar-pais";
export const TEXTO_ELEGIR_PAIS = "Elige el país para ver sus números";

/** Aviso al quedarse sin conexión en una pantalla de emergencia. No promete que la app funcione sin red. */
export const TEXTO_SIN_CONEXION =
  "Sin conexión. Quédate en esta página: abrir otra necesita internet. Para llamar no necesitas internet, sí señal de telefonía.";

export const TEXTO_FUERA_DE_COLOMBIA = "Puente solo atiende solicitudes en Colombia. Si estás en otro lugar, llama a su línea de emergencias.";

export const MOTIVO_SIN_UBICACION: Readonly<Record<MotivoSinUbicacion, string>> = {
  "contexto-no-seguro": "Esta página no está en una conexión segura, así que el teléfono no deja usar la ubicación.",
  "no-soportado": "Este teléfono o navegador no permite usar la ubicación.",
  "permiso-denegado": "No diste permiso de ubicación. Puedes cambiarlo en los ajustes del navegador.",
  "no-disponible": "El teléfono no pudo darnos tu ubicación ahora. Puede ser poca señal de GPS.",
  "precision-insuficiente": "La ubicación del teléfono es muy poco precisa. No la mostramos para no confundir a quien te busque.",
  cancelada: "Cancelaste la búsqueda de tu ubicación.",
};

/** Todo el copy fijo en una lista: lo recorren los tests de jerga y de promesas. */
export const TODOS_LOS_TEXTOS_SOS: readonly string[] = [
  TITULO_SOS,
  TEXTO_NO_REEMPLAZA,
  TEXTO_SIN_RESPUESTA_ASEGURADA,
  TEXTO_SIN_AVISOS,
  TEXTO_NADA_SE_GUARDA,
  TEXTO_NO_REGISTRADA,
  TEXTO_ENLACE_SALE_DE_PUENTE,
  TEXTO_OTRA_NECESIDAD,
  ENLACE_OTRA_NECESIDAD.texto,
  TEXTO_FUERA_DE_COLOMBIA,
  ENLACE_CAMBIAR_PAIS,
  TEXTO_ELEGIR_PAIS,
  TEXTO_SIN_CONEXION,
  ...Object.values(MOTIVO_SIN_UBICACION),
];
