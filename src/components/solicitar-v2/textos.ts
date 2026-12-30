/**
 * Todo el texto fijo del asistente "Pedir ayuda" v2, en un solo sitio (es-CO, tuteo, frases cortas).
 *
 * Un test (`textos.test.ts`) pasa cada cadena por la lista negra de jerga y de promesas del
 * glosario y exige que no haya patrocinio ni donaciones: este flujo es de emergencia y no vende nada
 * (invariante 3 del juez). Quien añada una frase aquí queda cubierto sin acordarse de nada.
 */

import { CASILLA_DATOS_FICTICIOS, ROTULO_PROYECTO } from "../../content/aviso-proyecto";

export const TEXTO_WIZARD = {
  titulo: "Pedir ayuda",
  intro: "Elige con toques. Casi no tienes que escribir.",
  escribirEnVezDeElegir: "Escribir en vez de elegir",
  volverAElegir: "Volver a elegir con toques",
  atras: "Atrás",
  siguiente: "Siguiente",
  enviarYa: "Enviar ya con esto",
  enviar: "Enviar solicitud",
  enviando: "Enviando tu solicitud…",
  reintentar: "Reintentar",
} as const;

/** Título de cada paso (el índice 0 es el paso 1): `TOTAL_PASOS` entradas más la de la confirmación. */
export const TITULOS_PASO = [
  "¿Dónde estás?",
  "¿Qué necesitas?",
  "¿Cuántas personas son?",
  "¿Quieres dejar tu ubicación?",
  "Revisa y envía",
  "Solicitud enviada",
] as const;

export const TEXTO_LUGAR_PASO = {
  pais: "País",
  departamento: "Departamento",
  municipio: "Municipio",
  ayudaDepartamento: "Elige de la lista.",
  sinLista:
    "Si tu lugar no sale en la lista, prueba el formulario con texto: allí puedes buscar tu municipio escribiendo.",
} as const;

export const TEXTO_NECESIDAD = {
  ayuda: "Toca todo lo que haga falta. Puedes elegir varias cosas.",
  sinElegir: "Elige al menos una cosa para poder seguir.",
  atajo: "Si es lo único que necesitas, puedes enviar ya.",
  otraCosa: "¿Qué otra cosa necesitas? (opcional)",
} as const;

export const TEXTO_PERSONAS = {
  etiqueta: "Personas que necesitan ayuda",
  ayudaContador: "Cuéntate a ti también.",
  menos: "Una persona menos",
  mas: "Una persona más",
  hayAlguien: "¿Hay alguien de estos grupos? Toca los que apliquen.",
  /** Cuando hay riesgo para la vida, el 123 va por encima de todo lo demás (invariante 2). */
  peligro: "Si hay peligro para la vida ahora, llama primero a la línea de emergencias.",
} as const;

export const TEXTO_UBICACION = {
  ayuda: "Es opcional. Sirve para que quien lea tu solicitud te encuentre más fácil.",
  boton: "Usar mi ubicación",
  buscando: "Buscando tu ubicación…",
  lista: (radioM: number) => `Ubicación lista, con un margen de unos ${radioM} metros.`,
  quitar: "No compartir mi ubicación",
  noSePudo: "No pudimos saber dónde estás. No pasa nada: ya elegiste tu municipio.",
  telefonoEtiqueta: "Teléfono (opcional)",
  telefonoAyuda: "Solo si quieres que te llamen o te escriban. Puedes dejarlo en blanco.",
} as const;

export const TEXTO_REVISION = {
  lugar: "Lugar",
  necesidades: "Necesitas",
  personas: "Personas",
  ubicacion: "Ubicación",
  telefono: "Teléfono",
  ubicacionLista: "Se enviará tu ubicación.",
  porOtraPersona: "Estoy pidiendo ayuda por otra persona",
  consentimiento:
    "Autorizo el uso de mis datos únicamente para coordinar esta ayuda, incluido su procesamiento por un servicio automatizado (IA) para clasificar la solicitud (Ley 1581 de 2012).",
  detalleEtiqueta: "¿Algo más que quieras contar? (opcional)",
  detalleAyuda: "Por ejemplo, qué falta o cómo llegar. No escribas números de documento ni claves.",
  detalleAyudaDemo: "Usa datos ficticios. Lo que escribas aquí no se guarda en Puente.",
  sinConsentimiento: "Marca la casilla para poder enviar tu solicitud.",
  alcance: "Un coordinador humano revisará tu solicitud. Puente no puede asegurar que alguien te responda.",
  llamaPrimero: "Si el peligro es ahora, llama primero a la línea de emergencias.",
} as const;

export const TEXTO_FUERA_DE_COLOMBIA_WIZARD = {
  titulo: "Puente solo atiende solicitudes en Colombia",
  // Invariante 4 (debe decir EXPLÍCITAMENTE que no se registró nada): la frase vive en
  // `content/solicitud-no-registrada.ts`, compartida con /sos y la demo; FueraDeColombia la importa de allí.
  llamaPrimero: "Llama a la línea de emergencias de donde estás:",
  organizaciones: "Para buscar organizaciones que ayudan, mira la guía de recursos.",
  enlaceOrganizaciones: { href: "/recursos", texto: "Ver guía de recursos" },
  cambiarPais: "Cambiar el país",
} as const;

export const TEXTO_DEMO = {
  /** Título del aviso dentro de /solicitar. */
  rotulo: ROTULO_PROYECTO,
  aviso: "Si es una emergencia, llama primero. Aquí nadie va a responder: usa datos ficticios.",
  titulo: "Así se vería tu solicitud",
  /** Pantalla final cuando el envío de ejemplo está apagado: no se guarda nada y se dice sin rodeos. */
  nadaSeGuardo: "No se guardó nada: aquí no se están recibiendo solicitudes ficticias.",
  nadieVa: "Nadie irá a ayudarte. En una emergencia de verdad, llama a la línea de emergencias.",
  sinUbicacionNiTelefono: "No se pide nombre, teléfono, dirección ni ubicación. El texto de la solicitud no se guarda; los mensajes de la conversación sí, hasta el reinicio diario.",
  /** Reemplaza a `TEXTO_REVISION.alcance`: sin datos reales no hay coordinador que lea nada. */
  alcance: "Es una prueba con datos ficticios: ningún equipo de ayuda la recibe.",
  casilla: CASILLA_DATOS_FICTICIOS,
  sinCasilla: "Marca la casilla para poder enviar.",
  verOtra: "Probar de nuevo",
} as const;

export const TEXTO_ERROR_ENVIO = {
  /** Mismo texto que el formulario escrito: una sola frase para "no se envió". */
  general: "No se envió. No perdiste lo escrito.",
} as const;

/** Todo el copy fijo en una lista plana: lo recorren los tests de jerga, promesas y patrocinio. */
export function todosLosTextosDelWizard(): string[] {
  const grupos: ReadonlyArray<Record<string, unknown>> = [
    TEXTO_WIZARD,
    TEXTO_LUGAR_PASO,
    TEXTO_NECESIDAD,
    TEXTO_PERSONAS,
    TEXTO_UBICACION,
    TEXTO_REVISION,
    TEXTO_FUERA_DE_COLOMBIA_WIZARD,
    TEXTO_DEMO,
    TEXTO_ERROR_ENVIO,
  ];
  const textos: string[] = [...TITULOS_PASO];
  for (const g of grupos) {
    for (const valor of Object.values(g)) {
      if (typeof valor === "string") textos.push(valor);
      else if (typeof valor === "function") textos.push((valor as (n: number) => string)(120));
      else if (valor && typeof valor === "object" && "texto" in valor) textos.push(String((valor as { texto: string }).texto));
    }
  }
  return textos;
}
