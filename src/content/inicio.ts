import { FAQ, type Faq } from "./informacion";

/**
 * Texto de la home. Voz: tuteo y frases cortas, igual que el resto del sitio (formulario,
 * seguimiento, FAQ); quien lee puede estar asustada o con prisa. Cada afirmación de esta página
 * debe poder comprobarse en el producto: si deja de ser cierta, se corrige aquí.
 */

/**
 * Respuesta directa (AEO): lo primero que lee una persona, un buscador o un asistente de IA.
 * Dice qué es, para quién, qué NO es y qué datos guarda. Un test fija 40–80 palabras.
 */
export const RESPUESTA_DIRECTA =
  "Puente es una plataforma que conecta a personas afectadas por un desastre en Colombia con organizaciones y voluntarios que pueden ayudarles. Cuentas qué necesitas y en qué municipio estás, y un coordinador humano revisa tu solicitud. Puente no reemplaza al 123: si hay riesgo para la vida, llama primero. Tu teléfono y tu dirección solo los ve quien toma tu caso, y cada acceso queda registrado.";

/** Sin datos reales nadie revisa nada: la misma respuesta, en futuro y diciéndolo. */
export const RESPUESTA_DIRECTA_SIN_DATOS =
  "Puente es una plataforma para conectar a personas afectadas por un desastre en Colombia con organizaciones y voluntarios que pueden ayudarles. En el piloto, contarás qué necesitas y un coordinador revisará tu solicitud. Hoy todavía no atiende emergencias reales: nadie va a responder. Puente no reemplaza al 123: si hay riesgo para la vida, llama primero. No pide tu teléfono ni tu dirección.";

export function respuestaDirecta(sinDatosReales: boolean): string {
  return sinDatosReales ? RESPUESTA_DIRECTA_SIN_DATOS : RESPUESTA_DIRECTA;
}

export interface PasoComoFunciona {
  titulo: string;
  descripcion: string;
}

export const COMO_FUNCIONA: readonly PasoComoFunciona[] = [
  {
    titulo: "Cuentas qué necesitas",
    descripcion: "Eliges el municipio y escribes lo que pasa, en tus palabras. Toma un par de minutos y no necesitas cuenta.",
  },
  {
    titulo: "Una persona lo revisa",
    descripcion: "Un coordinador verificado toma tu caso. Si hay riesgo para la vida, el caso sube al primer lugar de la lista.",
  },
  {
    titulo: "Sigues tu caso",
    descripcion: "Recibes un enlace privado para ver el estado y conversar con quien te atiende, sin dar tu teléfono a desconocidos.",
  },
];

export const COMO_FUNCIONA_SIN_DATOS: readonly PasoComoFunciona[] = [
  {
    titulo: "Cuentas qué necesitas",
    descripcion: "Eliges el municipio y escribes lo que pasa, en tus palabras. Hoy es una prueba: usa datos ficticios.",
  },
  {
    titulo: "Una persona lo revisará",
    descripcion: "En el piloto, un coordinador verificado tomará tu caso. Si hay riesgo para la vida, sube al primer lugar de la lista.",
  },
  {
    titulo: "Sigues tu caso",
    descripcion: "Recibes un enlace privado para ver el estado. Hoy la conversación es de prueba: no hay equipos de ayuda detrás.",
  },
];

export function comoFunciona(sinDatosReales: boolean): readonly PasoComoFunciona[] {
  return sinDatosReales ? COMO_FUNCIONA_SIN_DATOS : COMO_FUNCIONA;
}

export interface HechoConfianza {
  titulo: string;
  descripcion: string;
}

/** Tres hechos que el producto cumple hoy. Sin cifras de impacto ni testimonios: aún no existen. */
export const HECHOS_CONFIANZA: readonly HechoConfianza[] = [
  {
    titulo: "Tu contacto no es público",
    descripcion: "Solo quien toma tu caso lo ve, y cada vez que lo abre queda registrado quién, cuándo y por qué.",
  },
  {
    titulo: "El mapa no te señala",
    descripcion: "Muestra zonas agrupadas, nunca una casa. Una zona solo aparece cuando reúne al menos 5 casos.",
  },
  {
    titulo: "Decimos qué falta",
    descripcion: "Proyecto completo, sin datos reales: todavía no atiende emergencias. Publicamos qué falta antes de recibir casos reales.",
  },
];

/** Dónde se explica el estado del piloto (ancla de /confianza). */
export const ENLACE_ESTADO_PILOTO = "/confianza#estado-del-piloto";

export interface TarjetaRol {
  clave: "afectado" | "voluntario" | "coordinador";
  titulo: string;
  descripcion: string;
  etiquetaCta: string;
  href: string;
}

export const TARJETAS_ROL: readonly TarjetaRol[] = [
  {
    clave: "afectado",
    titulo: "Necesito ayuda",
    descripcion: "Cuéntanos qué necesitas y dónde estás.",
    etiquetaCta: "Pedir ayuda",
    href: "/solicitar",
  },
  {
    clave: "voluntario",
    titulo: "Quiero ayudar",
    descripcion: "Registra tu organización o colectivo y apoya casos de forma coordinada, sin estorbar a los equipos.",
    etiquetaCta: "Cómo ayudar",
    href: "/ayudar",
  },
  {
    clave: "coordinador",
    titulo: "Soy coordinador",
    descripcion: "Entra al panel para tomar casos, hablar con quien pidió ayuda y seguir cada solicitud.",
    etiquetaCta: "Entrar al panel",
    href: "/ingresar",
  },
];

/**
 * Preguntas de la home: se REUTILIZAN las de FAQ (una sola fuente de verdad) por el comienzo de
 * su enunciado. Si alguien reescribe una pregunta, `faqDeInicio` falla al cargar el módulo y el
 * test lo señala, en vez de dejar la home con una pregunta de menos sin que nadie se entere.
 */
const PREGUNTAS_DE_INICIO = [
  "Acabo de registrar mi solicitud",
  "Estoy en una emergencia que amenaza mi vida",
  "¿Quién puede ver mi nombre",
  "¿Mi dirección exacta va a aparecer",
  "Soy voluntario",
] as const;

export function faqDeInicio(
  prefijos: readonly string[] = PREGUNTAS_DE_INICIO,
  fuente: readonly Faq[] = FAQ,
): Faq[] {
  return prefijos.map((prefijo) => {
    const encontrada = fuente.find((f) => f.q.startsWith(prefijo));
    if (!encontrada) throw new Error(`La FAQ de la home no encuentra la pregunta que empieza por "${prefijo}"`);
    return encontrada;
  });
}

export const FAQ_INICIO: Faq[] = faqDeInicio();
