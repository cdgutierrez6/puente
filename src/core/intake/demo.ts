import type { EntradaSolicitud } from "./schema";
// Frase fija "no se registró nada": una sola fuente de verdad (content/, ver ADR-0008) con /sos y el asistente.
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";

/**
 * El servidor NO conoce el país de quien lee estos mensajes (un visitante de la demo puede estar en
 * cualquier lugar) y el 123 solo es el número local en Colombia. Por eso los mensajes de este archivo
 * no llevan número: dicen "número local" y la pantalla compone el número correcto con
 * src/content/emergencia. Lo fija demo.test.ts (prohíbe el literal "123").
 */
const LLAMA_AL_NUMERO_LOCAL = "Si es una emergencia real, llama al número local de emergencias.";

/**
 * Guardia del intake en MODO DEMO (lógica pura, sin IO).
 *
 * El demo es público y su base no está cifrada ni tiene DPA: un visitante que escriba su teléfono
 * real no puede dejar rastro. Por eso en demo solo se aceptan texto y municipio. Esta guardia
 * decide, ANTES de tocar la base, si la solicitud trae algo que parezca dato personal.
 *
 * Es heurística, no una garantía: reconoce formatos (dígitos, correo, "calle 12"), no cifras
 * escritas en palabras ("tres cero cero…"). Por eso es CAPA ADICIONAL: en demo además no se crea
 * CasoContacto ni se guarda el texto original, así que lo que se escape no se persiste en claro
 * como PII (solo alimenta el triaje por reglas en memoria).
 */

export interface ProblemaDemo {
  campo: string;
  mensaje: string;
}

/**
 * 7+ dígitos seguidos, con a lo sumo TRES separadores (espacio, punto o guion) entre cada par.
 * Cubre celulares (300 123 4567, +57 300-123-4567), fijos y cédulas (1.234.567.890). Siete es el
 * mínimo de un teléfono fijo local; "somos 5, 3 niños" no llega nunca a siete dígitos seguidos.
 */
const RE_SECUENCIA_NUMERICA = /\d(?:[ .-]{0,3}\d){6,}/;

const RE_CORREO = /[^\s@]+@[^\s@]+\.[^\s@]+/;

/**
 * Dirección postal colombiana: vía + número ("calle 12", "cra. 7", "kr 45") o "# 12-34".
 * Se exige el número a propósito: "la calle está inundada" es información útil y no es una dirección.
 */
const RE_DIRECCION = /\b(?:calle|carrera|cll|cra|kr|kra|cl|cr|avenida|av|diagonal|diag|transversal|tv)\.?\s*\d|#\s*\d/i;

const DETECTORES_TEXTO: ReadonlyArray<{ patron: RegExp; que: string }> = [
  { patron: RE_SECUENCIA_NUMERICA, que: "un número de teléfono o de cédula" },
  { patron: RE_CORREO, que: "un correo electrónico" },
  { patron: RE_DIRECCION, que: "una dirección" },
];

export function problemasDeTexto(campo: string, valor: string | undefined): ProblemaDemo[] {
  if (!valor) return [];
  return DETECTORES_TEXTO.filter((d) => d.patron.test(valor)).map((d) => ({
    campo,
    mensaje: `El texto parece contener ${d.que}. Aquí no se aceptan datos personales.`,
  }));
}

/** Campos estructurados con PII: en demo no se aceptan ni vacíos de significado, solo ausentes. */
function problemasDeCamposPersonales(input: EntradaSolicitud): ProblemaDemo[] {
  const c = input.contacto;
  const problemas: ProblemaDemo[] = [];
  if (c?.nombre) problemas.push({ campo: "contacto.nombre", mensaje: "No escribas nombres reales: usa solo datos ficticios." });
  if (c?.telefono) problemas.push({ campo: "contacto.telefono", mensaje: "No escribas teléfonos reales: usa solo datos ficticios." });
  if (c?.direccionExacta) {
    problemas.push({ campo: "contacto.direccionExacta", mensaje: "No escribas direcciones reales: usa solo datos ficticios." });
  }
  if (input.latExacta != null || input.lngExacta != null) {
    problemas.push({ campo: "latExacta", mensaje: "No se aceptan coordenadas exactas: aquí no hay datos reales." });
  }
  return problemas;
}

/** Devuelve todos los problemas encontrados (lista vacía = la solicitud es admisible en demo). */
export function problemasDeSolicitudDemo(input: EntradaSolicitud): ProblemaDemo[] {
  return [
    ...problemasDeCamposPersonales(input),
    ...problemasDeTexto("texto", input.texto),
    ...problemasDeTexto("ubicacionTexto", input.ubicacionTexto),
  ];
}

export const MENSAJE_DATOS_EN_DEMO =
  "Proyecto sin datos reales: no se aceptan datos personales (nombre, teléfono, dirección, " +
  "coordenadas exactas, cédula ni correo). Quítalos y vuelve a enviar. " +
  LLAMA_AL_NUMERO_LOCAL;

/**
 * Respuesta cuando el envío de ejemplo está APAGADO (ver `recibeSolicitudesDeEjemplo`): la instalación
 * sin datos reales no puede garantizar el borrado diario, así que no crea nada (ADR-0010). Código estable (mismo estilo que REGISTRO_NO_DISPONIBLE_EN_DEMO) para que el
 * cliente y los tests no dependan del texto.
 */
export const CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO = "SOLICITUD_NO_DISPONIBLE_EN_DEMO";

export const MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO =
  "Aquí no se están recibiendo solicitudes ficticias: no se guarda nada y nadie va a atender esta solicitud. " +
  `${TEXTO_NO_REGISTRADA} ` +
  LLAMA_AL_NUMERO_LOCAL;
