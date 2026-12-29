/**
 * Cómo se presenta una instalación sin datos reales (PUENTE_MODO=demo): FUENTE ÚNICA del rótulo y de
 * la advertencia. Es un proyecto que funciona de punta a punta con datos ficticios, pero NO atiende
 * emergencias; las dos cosas se dicen siempre juntas. Lo que falta se detalla en /hoja-de-ruta.
 * El número de emergencia no va aquí: depende del país y lo pone la pantalla (content/emergencia).
 */
export const ROTULO_PROYECTO = "Proyecto completo, sin datos reales";

/** Fila plegada del aviso en celular: insignia corta más la advertencia que no puede faltar. */
export const INSIGNIA_PROYECTO = ROTULO_PROYECTO;
export const RESUMEN_PROYECTO = "No atiende emergencias reales";

export const NADIE_RESPONDE = "Todavía no atiende emergencias reales: nadie va a responder.";

/** Lo pendiente, fiel a /hoja-de-ruta y /confianza (no es solo revisar). */
/** Versión corta para la franja de arriba: en escritorio debe caber en una línea. */
export const NADIE_RESPONDE_CORTO = "No atiende emergencias: nadie va a responder.";
export const PENDIENTE_PARA_CASOS_REALES =
  "Antes de recibir casos reales faltan revisión legal y de seguridad, pruebas con personas y organizaciones y equipos de rescate conectados.";

export const CASILLA_DATOS_FICTICIOS = "Entiendo que uso datos ficticios y que nadie va a responder.";

/** Para qué sirve, dicho como intención: hoy no lo hace con casos reales y aquí no hay cifras. */
export const PARA_QUE_SIRVE =
  "Está pensado para que, en un desastre, los pedidos de ayuda queden en un solo lugar, ordenados por urgencia, y las organizaciones vean cuáles ya tienen quién los atienda.";

/** Las preguntas frecuentes describen el funcionamiento previsto; sin datos reales hay que decirlo. */
export const FAQ_SON_DEL_FUNCIONAMIENTO_PREVISTO =
  "Estas respuestas describen cómo funcionará con casos reales. Hoy no atiende emergencias y nadie va a responder.";

/** Pantalla de seguimiento de un caso ficticio: va fija arriba, haya o no conversación. */
export const CASO_FICTICIO = "Caso ficticio: nadie va a ir ni a responder.";

/** Va dentro de la conversación: quien escribe del otro lado es cualquiera que esté probando. */
export const CONVERSACION_DE_PRUEBA =
  "Conversación de prueba: del otro lado está quien use el panel de ejemplo, que puede ser otro visitante. No es un equipo de ayuda.";

/** Lo del formulario no se guarda; lo de la conversación sí. Se dice donde se escribe. */
export const MENSAJES_SE_GUARDAN =
  "No escribas datos reales: los mensajes se guardan hasta el reinicio diario y los puede leer quien entre al panel de ejemplo.";

/** Caso de un visitante: no hay caja de texto, así que no se le pide «no escribir». */
export const MENSAJES_FIJOS_SE_GUARDAN =
  "Los mensajes se guardan hasta el reinicio diario y los puede leer quien entre al panel de ejemplo.";
