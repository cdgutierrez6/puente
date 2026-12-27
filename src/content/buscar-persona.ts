/**
 * Contenido de /buscar-persona (T10.16). Puente NO registra personas buscadas, NO guarda nada
 * y NO hace reconocimiento facial: solo apunta a quien sí tiene el mandato y el procedimiento.
 * Un registro propio nacería con el mismo problema de cifras contradictorias entre fuentes
 * (informe 12b §7) y con datos sensibles (Ley 1581).
 *
 * Una sola fuente de verdad: la página solo pinta estos datos y el test los vigila.
 */

/** Cuándo se tomó cada dato de la investigación. NO es una fecha de verificación del enlace. */
export const CONSULTA_FUENTES = "diciembre de 2026";

export type EstadoEnlace = "oficial" | "no-oficial";

export interface EnlaceBusqueda {
  id: string;
  nombre: string;
  /** Qué hace, en una frase y sin prometer resultados. */
  descripcion: string;
  /** Sin href = el enlace exacto no está confirmado y NO se inventa: se muestra solo el nombre. */
  href: string | null;
  estado: EstadoEnlace;
  /** Mes de consulta de la fuente (informes 01 y 12b). */
  consultado: string;
  /** Qué falta comprobar antes de darlo por vigente. */
  porVerificar: string;
}

export interface BloqueBuscarPersona {
  id: "oficial" | "mensaje" | "ciudadanas";
  titulo: string;
  introduccion: string;
  enlaces: readonly EnlaceBusqueda[];
  /** Leyenda obligatoria sobre el bloque cuando no es oficial. */
  advertencia?: string;
}

export const TITULO_BUSCAR_PERSONA = "Buscar a una persona";

export const INTRO_BUSCAR_PERSONA =
  "Puente no guarda nombres, fotos ni cédulas de personas buscadas. Aquí solo te llevamos a quienes sí tienen ese trabajo.";

export const TEXTO_PELIGRO_PRIMERO = "Si alguien está en peligro ahora, llama primero al número de emergencias.";

export const TEXTO_SIN_PROMESAS =
  "Estas páginas son de otras organizaciones. Puente no puede asegurar que encuentren a la persona ni cuánto tardan en responder.";

/** Solo fuera de Colombia. Los dos enlaces del CICR sirven en otros países; el resto es de Colombia. */
export const TEXTO_SOLO_COLOMBIA_BUSCAR =
  "Esta lista se preparó para Colombia: la Cruz Roja Colombiana, Medicina Legal y las herramientas de ciudadanos son de allí. Los enlaces del Comité Internacional de la Cruz Roja son internacionales.";

export const TEXTO_NADA_SE_GUARDA_BUSCAR = "Esta página no te pide datos y no guarda nada de lo que haces en ella.";

export const BLOQUES_BUSCAR_PERSONA: readonly BloqueBuscarPersona[] = [
  {
    id: "oficial",
    titulo: "1. Organizaciones oficiales y humanitarias",
    introduccion: "Empieza por aquí. Son las que tienen el procedimiento para buscar y para reunir familias.",
    enlaces: [
      {
        id: "cruz-roja-colombiana",
        nombre: "Cruz Roja Colombiana",
        descripcion: "Ayuda a restablecer el contacto entre familiares separados por una emergencia.",
        href: "https://www.cruzrojacolombiana.org",
        estado: "oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Sección exacta del servicio de contacto familiar en Colombia.",
      },
      {
        id: "cicr-restablecimiento-contacto",
        nombre: "Comité Internacional de la Cruz Roja: restablecimiento del contacto familiar",
        descripcion: "Explica el servicio que usan las sociedades de la Cruz Roja en desastres y conflictos.",
        href: "https://www.icrc.org/en/what-we-do/restoring-family-links",
        estado: "oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Está en inglés; no hay confirmación de la versión en español.",
      },
      {
        id: "family-links",
        nombre: "Family Links (sitio de enlaces del CICR)",
        descripcion: "Portal donde se publican búsquedas y mensajes entre familiares.",
        href: "https://familylinks.icrc.org",
        estado: "oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Si el portal está activo para este evento en Colombia.",
      },
      {
        id: "medicina-legal",
        nombre: "Instituto Nacional de Medicina Legal: registro de personas desaparecidas",
        descripcion: "Entidad oficial que lleva el registro nacional de personas desaparecidas.",
        href: "https://www.medicinalegal.gov.co",
        estado: "oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Es la página principal; falta confirmar el enlace exacto de la consulta pública.",
      },
    ],
  },
  {
    id: "mensaje",
    titulo: "2. Si quieres avisar que estás bien",
    introduccion:
      "El Comité Internacional de la Cruz Roja ofrece mensajes cortos ya escritos para que un familiar sepa de ti. Pregunta a la Cruz Roja Colombiana cómo hacerlo en Colombia: ese procedimiento no está verificado.",
    enlaces: [],
  },
  {
    id: "ciudadanas",
    titulo: "3. Herramientas de ciudadanos",
    introduccion:
      "Las ha creado gente que quiere ayudar. Pueden mostrar fotos y cédulas a cualquiera que entre, y algunas usan reconocimiento facial.",
    advertencia: "No son oficiales. Piensa qué datos dejas.",
    enlaces: [
      {
        id: "colombia-te-busca",
        nombre: "Colombia Te Busca",
        descripcion: "Registro ciudadano de personas desaparecidas, con fotos y datos públicos.",
        href: null,
        estado: "no-oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Quién la opera, si sigue activa y su dirección exacta.",
      },
      {
        id: "encontrados-co",
        nombre: "Encontrados.co",
        descripcion: "Compara fotos de personas encontradas con reportes. Usa reconocimiento facial.",
        href: null,
        estado: "no-oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Quién la opera, si sigue activa y su dirección exacta.",
      },
      {
        id: "asocapitales",
        nombre: "Asocapitales: herramienta del terremoto",
        descripcion: "Mapa de personas buscadas en ciudades capitales. Pide cédula, foto y ubicación.",
        href: null,
        estado: "no-oficial",
        consultado: CONSULTA_FUENTES,
        porVerificar: "Si sigue activa y su dirección exacta.",
      },
    ],
  },
];

/** `rel` de todo enlace externo: sin referer ni acceso a la pestaña de origen. */
export const REL_ENLACE_EXTERNO = "noopener noreferrer";
