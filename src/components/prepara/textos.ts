/**
 * Textos propios de "Prepara tu teléfono" (T10.13). Los consejos de supervivencia NO están aquí:
 * viven en `consejos/CO/atrapado.ts` y llegan por la tarjeta. Este archivo solo trae lo que Puente
 * dice de sí misma y de cómo guardar la tarjeta en el teléfono.
 *
 * Lo que NO se dice, a propósito:
 *  - Que la página "funcione sin internet": aún no existe el service worker (D4 pendiente). Si algún
 *    día existe, este texto cambia en el mismo commit; `textos.test.ts` impide afirmarlo antes.
 *  - Nada de ubicación guardada: la "última posición conocida" quedó fuera (D-13-8).
 *  - Nada de rescate, tiempos ni "ayuda en camino".
 */
export const TITULO_PREPARA = "Prepara tu teléfono";

export const INTRO_PREPARA =
  "Hazlo hoy, con calma, antes de que pase algo. Bajo escombros o encerrado, muchas veces no hay señal ni batería, y esta página puede no abrir.";

export const TEXTO_EMERGENCIA_PRIMERO = "Si hay riesgo para tu vida ahora mismo, no sigas leyendo: llama.";

export const TITULO_LIMITE_HONESTO = "Lo que Puente no puede hacer";
export const LIMITES_HONESTOS: readonly string[] = [
  "Esta página todavía no se guarda sola para abrirla sin internet. Por eso te pedimos que guardes tú la tarjeta como imagen.",
  "Puente no es el servicio de emergencias y no puede asegurar que alguien llegue.",
  "Un teléfono no reemplaza el silbato ni los golpes. Si puedes, ten un silbato a mano.",
  "Aquí no guardamos tu ubicación ni la de nadie.",
];

export const TITULO_LISTA_PREVIA = "Cinco cosas para hacer hoy";
export const PASOS_PREVIOS: readonly { titulo: string; detalle: string }[] = [
  {
    titulo: "Guarda la tarjeta en tus fotos",
    detalle: "Descarga la imagen de abajo o haz una captura de pantalla. Así la tienes aunque no haya internet.",
  },
  {
    titulo: "Haz que se vea sin desbloquear el teléfono",
    detalle: "Si tu teléfono lo permite, pon la tarjeta como fondo de la pantalla de bloqueo.",
  },
  {
    titulo: "Guarda el número de emergencias",
    detalle: "Ponlo en tus contactos con un nombre que no se preste a dudas, por ejemplo «Emergencias».",
  },
  {
    titulo: "Cuida la batería",
    detalle: "Carga el teléfono cuando puedas y activa el ahorro de batería.",
  },
  {
    titulo: "Cuéntaselo a alguien de confianza",
    detalle: "Enséñale la tarjeta a tu familia o a quien vive contigo, para que todos sepan qué dice.",
  },
];

export const TITULO_TARJETA = "La tarjeta";
export const TEXTO_TARJETA_PARA_COLOMBIA = "Esta tarjeta es para Colombia: el número y la guía son colombianos.";
export const ETIQUETA_DESCARGAR = "Descargar la imagen de la tarjeta";
export const NOMBRE_ARCHIVO_TARJETA = "tarjeta-atrapado.svg";
export const RUTA_TARJETA = "/tarjeta-atrapado.svg";
export const ALT_TARJETA = "Tarjeta de cinco líneas para quien está atrapado. El mismo texto está escrito debajo.";

export const TITULO_TEXTO_TARJETA = "El texto de la tarjeta";
export const AYUDA_TEXTO_TARJETA =
  "Es lo mismo que dice la imagen, escrito para que lo lea tu lector de pantalla o lo puedas agrandar.";
export const TEXTO_TARJETA_NO_DISPONIBLE =
  "Ahora mismo no podemos mostrar la tarjeta. Llama al número de emergencias y pide ayuda a quien esté cerca.";

export const TITULO_FUENTE = "De dónde sale";
export const TEXTO_FUENTE_TARJETA =
  "Las líneas están en la guía de la UNGRD. Aún no las ha firmado una persona experta: por eso la tarjeta lo dice.";

export const TODOS_LOS_TEXTOS_PREPARA: readonly string[] = [
  TITULO_PREPARA,
  INTRO_PREPARA,
  TEXTO_EMERGENCIA_PRIMERO,
  TITULO_LIMITE_HONESTO,
  ...LIMITES_HONESTOS,
  TITULO_LISTA_PREVIA,
  ...PASOS_PREVIOS.flatMap((p) => [p.titulo, p.detalle]),
  TITULO_TARJETA,
  TEXTO_TARJETA_PARA_COLOMBIA,
  ETIQUETA_DESCARGAR,
  ALT_TARJETA,
  TITULO_TEXTO_TARJETA,
  AYUDA_TEXTO_TARJETA,
  TEXTO_TARJETA_NO_DISPONIBLE,
  TITULO_FUENTE,
  TEXTO_FUENTE_TARJETA,
];
