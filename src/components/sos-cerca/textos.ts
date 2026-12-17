/**
 * Textos fijos de /sos/cerca (T10.12): UNA fuente de verdad para la pantalla y para los tests.
 *
 * Regla de oro (juez 14): aquí NO hay consejos de rescate. Los consejos ("qué hacer mientras
 * llega el personal") salen solo del resolver (`resolverConsejos`), que exige estado, fuente y
 * firma. Lo que SÍ vive aquí es lo mínimo que el RFC (13 §1.3, B0) define como texto fijo:
 * mirar tu propia seguridad, alejarte si hay peligro y no entrar a edificios dañados; más
 * instrucciones de la pantalla (qué botón hace qué) y avisos de límites.
 *
 * Todo lo que no está verificado se dice como "llama al número local y pregunta" (nunca se
 * inventa un protocolo). `{NUMERO}` lo reemplaza la pantalla con el número del registro de
 * emergencia: aquí nunca se escribe una cifra.
 */

export const TITULO_CERCA = "Hay alguien atrapado cerca";

export const TEXTO_APOYO_NO_PRINCIPAL =
  "Esta página es un apoyo. Lo principal es la llamada: no dependas de Puente, y menos si no tienes señal.";

// ── Paso 0: ¿estás en el lugar? ──────────────────────────────────────────────────────────
export const PREGUNTA_MODO = "¿Estás en el lugar donde está la persona?";
export const OPCION_PRESENTE = "Sí, estoy en el lugar";
export const OPCION_REMOTO = "No, estoy lejos (soy familiar, amigo o vi un aviso)";

// ── B0: primero tu seguridad ─────────────────────────────────────────────────────────────
export const TITULO_B0 = "Primero, tu seguridad";
export const PREGUNTA_B0 = "¿Hay alguno de estos peligros donde estás tú?";
export const PELIGROS_B0 = [
  "Olor a gas",
  "Agua que sube",
  "Cables caídos",
  "Paredes o techos que se mueven",
  "Nuevos temblores",
] as const;
export const RESPUESTA_B0_SI = "Sí, hay peligro";
export const RESPUESTA_B0_NO = "No veo ninguno";

/** Si hay peligro la pantalla se detiene aquí: no se muestra ningún paso de ayuda (test). */
export const TEXTO_ALEJATE = "Aléjate. Llama desde un sitio seguro.";
export const TEXTO_VOLVER_A_EMPEZAR = "Ya estoy en un sitio seguro: volver a empezar";

/** Texto fijo de B0 (13 §1.3; 09 C-B13). Es una prohibición, no una instrucción de rescate. */
export const TEXTO_NO_ENTRAR = "No entres a edificios dañados.";

// ── B1: llama y avisa ────────────────────────────────────────────────────────────────────
export const TITULO_B1 = "Llama y avisa";
export const TEXTO_B1_INTRO = "Llama primero. Di dónde estás y lo que ves. Estos datos te los pueden pedir:";
export const TITULO_DATOS = "Datos que te pueden pedir";
export const AYUDA_DATOS = "Toca lo que sepas. Si no sabes algo, dilo así por teléfono: no lo inventes.";
export const ETIQUETA_PERSONAS = "¿Cuántas personas?";
export const ETIQUETA_HERIDOS = "¿Hay heridos?";
export const ETIQUETA_PELIGROS = "¿Qué peligros ves?";
export const ETIQUETA_RESPONDE = "¿La persona responde?";
export const ETIQUETA_REFERENCIA = "Dirección o punto de referencia";
export const ETIQUETA_MUNICIPIO = "Municipio o barrio";

// ── B2: mientras llega el personal ───────────────────────────────────────────────────────
export const TITULO_B2 = "Mientras llega el personal";
/** Se muestra cuando ningún consejo de esta etapa está firmado: nunca se rellena con consejos sueltos. */
export const TEXTO_B2_SIN_CONSEJOS =
  "Todavía estamos revisando con personas expertas los consejos de esta etapa y no los mostramos. Llama al {NUMERO} y pregunta qué hacer mientras tanto.";

// ── B3: avisar a alguien de confianza ────────────────────────────────────────────────────
export const TITULO_B3 = "Avisa a alguien de confianza";
export const TEXTO_B3_INTRO =
  "Puedes mandarle a alguien un mensaje con el lugar y lo que sabes, para que también llame. Tú decides a quién.";

// ── B4: cuando lleguen los equipos ───────────────────────────────────────────────────────
export const TITULO_B4 = "Cuando lleguen los equipos";
export const TEXTO_B4_SIN_CONSEJOS =
  "Cuando estén en el lugar, sigue sus indicaciones. Si dudas de algo, pregúntales a ellos.";

// ── Modo remoto: familiar o testigo que NO está en el lugar (juez 14, corrección d.2) ────
export const TITULO_REMOTO = "Estoy lejos del lugar";
export const TEXTO_REMOTO_LLAMADA =
  "Llama al número de emergencias del lugar donde está la persona. Si está fuera de Colombia, este número puede no servir: busca el de ese país.";

export const TITULO_NO_IR = "No vayas por tu cuenta a la zona";
export const TEXTO_NO_IR =
  "Ir corriendo puede ponerte en peligro. Antes de moverte, llama al {NUMERO} y pregunta si te conviene ir.";

export const TITULO_REUNIR = "Reúne estos datos";
export const AYUDA_REUNIR = "Escribe lo que sepas. Nada se guarda ni sale de tu teléfono.";
export const DATOS_A_REUNIR = [
  "La dirección o un punto de referencia del lugar, y el municipio.",
  "Cuántas personas crees que están atrapadas.",
  "Si alguna está herida.",
  "Cuándo y cómo hablaste con ella por última vez (hora, llamada o mensaje).",
  "El teléfono de la persona atrapada y el tuyo.",
  "Si sabes de algún peligro: gas, agua, humo o cables.",
] as const;
export const ETIQUETA_ULTIMO_CONTACTO = "Último contacto (hora y cómo)";
export const ETIQUETA_TELEFONO_PERSONA = "Teléfono de la persona atrapada";
export const ETIQUETA_TELEFONO_MIO = "Tu teléfono";

export const TITULO_QUE_DECIR = "Qué decir cuando contesten";
export const TEXTO_QUE_DECIR_AYUDA = "Léelo despacio. Lo que no sepas, déjalo como «No sé».";
export const TEXTO_PREGUNTA_FINAL =
  "Al terminar pregunta: ¿hay algo más que deba hacer o tener listo? No hagas nada que no te indiquen.";
export const TEXTO_DEJA_TELEFONO_LIBRE = "Deja tu teléfono libre: pueden llamarte de vuelta.";
export const TITULO_REMOTO_COMPARTIR = "Avisar a otro familiar";
export const TEXTO_REMOTO_COMPARTIR =
  "Puedes mandarle a otro familiar el mensaje con estos datos, para que también llame. Tú decides a quién.";

/** Todo el copy fijo en una lista: lo recorren los tests de jerga, promesas y lista negra de consejos. */
export const TODOS_LOS_TEXTOS_CERCA: readonly string[] = [
  TITULO_CERCA,
  TEXTO_APOYO_NO_PRINCIPAL,
  PREGUNTA_MODO,
  OPCION_PRESENTE,
  OPCION_REMOTO,
  TITULO_B0,
  PREGUNTA_B0,
  ...PELIGROS_B0,
  RESPUESTA_B0_SI,
  RESPUESTA_B0_NO,
  TEXTO_ALEJATE,
  TEXTO_VOLVER_A_EMPEZAR,
  TEXTO_NO_ENTRAR,
  TITULO_B1,
  TEXTO_B1_INTRO,
  TITULO_DATOS,
  AYUDA_DATOS,
  ETIQUETA_PERSONAS,
  ETIQUETA_HERIDOS,
  ETIQUETA_PELIGROS,
  ETIQUETA_RESPONDE,
  ETIQUETA_REFERENCIA,
  ETIQUETA_MUNICIPIO,
  TITULO_B2,
  TEXTO_B2_SIN_CONSEJOS,
  TITULO_B3,
  TEXTO_B3_INTRO,
  TITULO_B4,
  TEXTO_B4_SIN_CONSEJOS,
  TITULO_REMOTO,
  TEXTO_REMOTO_LLAMADA,
  TITULO_NO_IR,
  TEXTO_NO_IR,
  TITULO_REUNIR,
  AYUDA_REUNIR,
  ...DATOS_A_REUNIR,
  ETIQUETA_ULTIMO_CONTACTO,
  ETIQUETA_TELEFONO_PERSONA,
  ETIQUETA_TELEFONO_MIO,
  TITULO_QUE_DECIR,
  TEXTO_QUE_DECIR_AYUDA,
  TEXTO_PREGUNTA_FINAL,
  TEXTO_DEJA_TELEFONO_LIBRE,
  TITULO_REMOTO_COMPARTIR,
  TEXTO_REMOTO_COMPARTIR,
];

/** Sustituye `{NUMERO}` por el número ya resuelto del registro de emergencias. */
export const conNumero = (texto: string, numero: string) => texto.replaceAll("{NUMERO}", numero);
