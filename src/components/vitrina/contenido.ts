import { URL_CI, URL_LICENCIA } from "./enlaces";

/**
 * Texto propio de la vitrina. Lo demás (respuesta directa, cómo funciona, hechos, roles, FAQ) se
 * REUTILIZA de `content/inicio.ts`: una sola fuente de verdad por dato.
 *
 * Regla de honestidad: aquí no hay cifras de impacto, testimonios ni logos. Cada afirmación se
 * puede comprobar en el repositorio o en la demo; un test lo vigila.
 */
export const HEROE = {
  etiqueta: "Código abierto · hecho en Colombia",
  titulo: "Conectamos a quien necesita ayuda con quien puede darla.",
  descripcion:
    "En un desastre, muchas manos quieren ayudar. Puente es software libre para coordinarlas. Proyecto completo, sin datos reales: pruébalo en un minuto. Todavía no atiende emergencias.",
  /** Va pegada al botón de apoyo: quien ve una imagen de ayuda puede creer que su dinero llega allí. */
  aclaracionApoyo: "Tu apoyo mantiene el software; no es una donación a personas afectadas.",
  enlaceAyudar: { etiqueta: "Cómo ayudarlas", href: "/ayudar" },
  /** El botón de apoyo sale del sitio (Sponsors); este lleva a lo que Puente explica sobre ese dinero. */
  enlaceUso: { etiqueta: "En qué se usa tu apoyo", href: "/apoyar" },
} as const;

export const ACCIONES_HEROE = {
  probar: "Recorrer el proyecto (60 s)",
  apoyar: "Apoyar en GitHub Sponsors",
  empresas: "Para empresas",
} as const;

export const LINEA_EMERGENCIA = {
  pregunta: "¿Necesitas ayuda de verdad?",
  accion: "Llama al 123",
  // Empieza por el texto visible ("Llama al 123"): el nombre accesible debe contenerlo (WCAG 2.5.3).
  etiquetaAccesible: "Llama al 123, línea de emergencias",
} as const;

/** Lo urgente, arriba de todo en la portada: sin abrir el menú ni bajar. */
export const ACCIONES_URGENTES = [
  // La acción principal de la portada: es el ÚNICO botón relleno del héroe (un test lo vigila).
  { etiqueta: "Pedir ayuda", href: "/solicitar", variante: "primario" },
  { etiqueta: "Emergencia", href: "/sos", variante: "secundario" },
] as const;

export const SECCION_DEMO = {
  titulo: "Míralo funcionar en 60 segundos",
  aviso: "Todo lo que verás son casos ficticios. No escribas datos reales.",
} as const;

export const HECHOS_COMPROBABLES = [
  {
    titulo: "Licencia AGPL-3.0",
    descripcion: "Puedes leer, usar y adaptar el código. Quien lo ofrezca como servicio publica sus cambios.",
    etiquetaEnlace: "Ver la licencia",
    href: URL_LICENCIA,
  },
  {
    titulo: "Pruebas automáticas públicas",
    descripcion: "Cada cambio pasa por pruebas que cualquiera puede revisar.",
    etiquetaEnlace: "Ver las pruebas",
    href: URL_CI,
  },
] as const;

export const PARA_EMPRESAS = {
  clave: "empresa",
  titulo: "Quiero evaluar Puente en mi empresa",
  descripcion: "Es código abierto: puedes revisarlo y probarlo antes de hablar con nadie.",
  etiquetaCta: "Para empresas",
} as const;

/**
 * Aclaración que acompaña SIEMPRE a la invitación a apoyar: el dinero al software no es una
 * donación a las personas afectadas. Es el mayor riesgo de confianza de esta portada.
 */
export const APOYO = {
  titulo: "Súmate",
  subtitulo: "Sostén el software",
  texto:
    "Puente es software libre y lo mantiene una persona. Si quieres que siga existiendo, puedes apoyarlo en GitHub Sponsors.",
  aclaracion:
    "Apoyar el software no es donar a las personas afectadas por un desastre: ese apoyo mantiene el código, no llega a quien pide ayuda.",
  etiquetaCta: "Apoyar en GitHub Sponsors",
  enlaceUso: { etiqueta: "En qué se usa el apoyo", href: "/apoyar" },
  enlaceDonar: { etiqueta: "Si quieres ayudar a personas afectadas, empieza aquí", href: "/ayudar" },
} as const;


/** La otra puerta de «Súmate»: ayudar a personas, sin dinero. */
export const PUERTA_PERSONAS = {
  titulo: "Ayuda a personas",
  texto: "Registra tu organización o colectivo y apoya casos.",
  etiquetaCta: "Cómo ayudar",
  href: "/ayudar",
} as const;
