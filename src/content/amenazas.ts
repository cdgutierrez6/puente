/**
 * Catálogo ÚNICO de amenazas (T10.3; informe 08 §6.6, RFC 13 §3 T10.3).
 *
 * Una sola fuente de verdad sobre CADA tipo de desastre que Puente conoce: cómo se comporta
 * (patrón y perfil temporal), qué suele necesitar la gente, qué fuentes oficiales alertan y qué
 * dicen las autoridades. De aquí deben leer, sin copiar, la guía, `/recursos`, el triage y el
 * glosario i18n. Si un dato de una amenaza vive en otro archivo, es una segunda fuente de verdad.
 *
 * DOS REGLAS QUE ESTE ARCHIVO NO PUEDE ROMPER (las vigila `__tests__/amenazas.test.ts`):
 *
 * 1. NADA DE ESTE ARCHIVO SE MUESTRA AL PÚBLICO TAL CUAL. Los `mensajes` son citas parafraseadas
 *    de una autoridad y nacen en estado "borrador": sin firma de un experto no se renderizan
 *    (invariante de seguridad vital de la ronda). Este catálogo es el REGISTRO de lo que se sabe y
 *    de dónde viene; publicar un consejo es otro paso (`src/content/guias/`).
 * 2. NADA SE AFIRMA SIN DECIR CÓMO SE SUPO. Cada fuente declara si se abrió la página
 *    (`pagina_abierta`) o solo se supo de ella por prensa o búsqueda (`secundaria`/`no_verificada`).
 *    Lo que no se pudo verificar queda con `verificadoEn: null`; no se rellena "por si acaso".
 *
 * Las amenazas "propuestas" aún NO existen en `TipoIncidente` (la migración M3a, T10.7, las
 * añade). Viven aquí para que el contenido se escriba y revise antes de tocar la base de datos.
 * Cuando M3a se aplique, el test de exhaustividad FALLA a propósito en el bloque "propuestas":
 * es la señal para mover esos ids a `TIPOS_INCIDENTE` y pasar el test a igualdad exacta.
 */
import { TIPOS_INCIDENTE, type CategoriaNecesidad, type TipoIncidente } from "@/core/domain/enums";

/** Amenazas del informe 08 §6.1 que todavía no son valores de `TipoIncidente`. */
export const TIPOS_AMENAZA_PROPUESTOS = [
  "TSUNAMI",
  "AVENIDA_TORRENCIAL",
  "ERUPCION_VOLCANICA",
  "CICLON_TROPICAL",
  "INCENDIO_FORESTAL",
  "TORMENTA_SEVERA",
  "SEQUIA",
  "OLA_DE_CALOR",
  "OLA_DE_FRIO",
  "AVALANCHA_NIEVE",
] as const;
export type TipoAmenazaPropuesto = (typeof TIPOS_AMENAZA_PROPUESTOS)[number];

/** Identificador de una ficha: un tipo vigente o uno propuesto. */
export type IdAmenaza = TipoIncidente | TipoAmenazaPropuesto;

/**
 * Patrón de coordinación (08 §3): lo que cambia entre desastres no es el nombre sino cuándo hay
 * aviso y cuánto dura.
 * P1 impacto súbito · P2 evacuación anunciada · P3 lenta · P4 por oleadas o compuesta.
 */
export type PatronCoordinacion = "P1" | "P2" | "P3" | "P4";

/** Perfil temporal derivado del tipo (13 §C4); NO es una fase guardada en base de datos. */
export type PerfilTemporal = "SUBITO" | "ANUNCIADO" | "LENTO";

/**
 * Cómo está una persona atrapada (13 §C2). Copia local de los 8 valores propuestos mientras T10.8
 * no cree el enum de dominio; entonces este tipo se reemplaza por el importado. "Aislado por vía
 * cortada" NO es una modalidad: es la bandera `flagAislados` (08 §5.4).
 */
export type ModalidadAtrapamientoPropuesta =
  | "ESCOMBROS_ESTRUCTURA"
  | "MOVIMIENTO_MASA_LODO"
  | "NIEVE"
  | "VEHICULO"
  | "AGUA_ATRAPADO"
  | "FUEGO_HUMO"
  | "ENCERRADO"
  | "OTRA";

/**
 * Categorías de necesidad que 08 §6.2 propone añadir y que aún no existen en el dominio. Se anotan
 * aparte para no mentir: `categoriasTipicas` solo usa categorías que de verdad existen hoy.
 */
export type CategoriaNecesidadPropuesta =
  | "EVACUACION_ASISTIDA"
  | "ANIMALES"
  | "LIMPIEZA_ESCOMBROS"
  | "PROTECCION_TERMICA"
  | "ENERGIA";

/** Categoría del estándar CAP 1.2 (S16). "NO_VERIFICADO": el estándar no nombra ese peligro. */
export type CategoriaCAP = "Geo" | "Met" | "Fire" | "Other" | "NO_VERIFICADO";

/**
 * Qué tanto se sabe que la amenaza ocurre en Colombia. "no_verificado" no es "no ocurre": es que
 * el informe no encontró base para afirmarlo.
 */
export type AplicabilidadColombia = "alta" | "media" | "no_verificado";

/**
 * Cómo se llegó a una fuente:
 * - pagina_abierta: se abrió y se leyó (hay `verificadoEn`).
 * - secundaria: solo se conoce por prensa o resultados de búsqueda; la página oficial no se abrió.
 * - no_verificada: se cita la entidad pero no se abrió nada (portal o enlace por confirmar).
 */
export type TipoAccesoFuente = "pagina_abierta" | "secundaria" | "no_verificada";

export interface FuenteOficial {
  nombre: string;
  /** https obligatorio (lo comprueba el test). */
  url: string;
  pais: "CO" | "US" | "INTERNACIONAL";
  tipoAcceso: TipoAccesoFuente;
  /** Fecha ISO (AAAA-MM-DD) en que alguien abrió la página; null si nunca se abrió. */
  verificadoEn: string | null;
}

/**
 * Cita de una autoridad, parafraseada. SIEMPRE borrador: ver regla 1 del encabezado.
 * `fuenteUrl` debe ser una de las `fuentesOficiales` de la misma ficha (así nunca se cita algo que
 * el catálogo no registre).
 */
export interface MensajeAutoridad {
  texto: string;
  fuenteUrl: string;
  /** Fecha ISO en que se leyó la fuente citada. */
  fechaConsulta: string;
  /** CO = autoridad colombiana. EXTRANJERA = no se trasplanta sin equivalente local (08 §4). */
  origen: "CO" | "EXTRANJERA";
  estado: "borrador";
}

export interface FichaAmenaza {
  /** Un tipo puede ser de dos patrones (p. ej. sismo: súbito, pero con réplicas). */
  patrones: readonly PatronCoordinacion[];
  /** Plural a propósito: el tsunami local es súbito y el regional es anunciado. Vacío = sin definir (OTRO). */
  perfilesTemporales: readonly PerfilTemporal[];
  categoriasTipicas: readonly CategoriaNecesidad[];
  categoriasNuevasPropuestas: readonly CategoriaNecesidadPropuesta[];
  modalidadesAtrapamiento: readonly ModalidadAtrapamientoPropuesta[];
  fuentesOficiales: readonly FuenteOficial[];
  aplicaA: { CO: AplicabilidadColombia; mundo: boolean };
  categoriaCAP: CategoriaCAP;
  mensajes: readonly MensajeAutoridad[];
}

/** Fecha en que se consultaron las fuentes de esta ronda (informe 08, sección 1). */
const CONSULTA = "2026-12-15";

// ── Fuentes reutilizadas (una URL, un solo lugar: varias amenazas citan la misma página) ──────────

const SGC_TSUNAMI: FuenteOficial = {
  nombre: "SGC: Colombia es un país en riesgo de tsunamis (5-nov-2023)",
  url: "https://www2.sgc.gov.co/Noticias/Paginas/Colombia-es-un-pais-en-riesgo-de-tsunamis.aspx",
  pais: "CO",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};
const SGC_SISMO_PREPARATIVOS: FuenteOficial = {
  nombre: "SGC: información de preparativos ante un sismo (31-ene-2019)",
  url: "https://www2.sgc.gov.co/Noticias/Paginas/Informaci%C3%B3n-de-preparativos-ante-un-Sismo.aspx",
  pais: "CO",
  tipoAcceso: "pagina_abierta",
  verificadoEn: "2026-12-26",
};
const SGC_SISMOS: FuenteOficial = {
  nombre: "SGC: Red Sismológica Nacional",
  url: "https://sismo.sgc.gov.co/",
  pais: "CO",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};
const DIMAR_PROTOCOLO_TSUNAMI: FuenteOficial = {
  nombre: "DIMAR/SNDAT: Protocolo Nacional de Detección y Alerta de Tsunami (v3, 2022)",
  url: "https://www.dimar.mil.co/sites/default/files/noticias/PROTOCOLO%20DETECCIO%C3%ACN%20Y%20ALERTA%20POR%20TSUNAMI_%20FIRMADO_11-02-2022.pdf",
  pais: "CO",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};
const SGC_VOLCANES: FuenteOficial = {
  nombre: "SGC: estados de alerta volcánica",
  url: "https://www2.sgc.gov.co/Paginas/estados-de-alerta-volcanes.aspx",
  pais: "CO",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};
const SGC_AVENIDAS: FuenteOficial = {
  nombre: "SGC y Universidad Javeriana: guía de zonificación de amenaza por avenidas torrenciales",
  url: "https://www2.sgc.gov.co/Noticias/Paginas/SGC-y-U-Javeriana-construyen-Gu%C3%ADa-Metodol%C3%B3gica-para-Zonificacion-de-Amenaza-por-Avenidas-Torrenciales.aspx",
  pais: "CO",
  tipoAcceso: "secundaria",
  verificadoEn: null,
};
const SGC_PORTAL: FuenteOficial = {
  nombre: "SGC: portal institucional (movimientos en masa)",
  url: "https://www.sgc.gov.co/",
  pais: "CO",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};
const IDEAM_FEWS: FuenteOficial = {
  nombre: "IDEAM: visor FEWS (alertas por creciente súbita e inundación)",
  url: "https://fews.ideam.gov.co/visorfews/nacional",
  pais: "CO",
  tipoAcceso: "secundaria",
  verificadoEn: null,
};
const IDEAM_PORTAL: FuenteOficial = {
  nombre: "IDEAM: portal institucional (alertas y pronósticos)",
  url: "https://www.ideam.gov.co/",
  pais: "CO",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};
const IDEAM_CICLONES: FuenteOficial = {
  nombre: "IDEAM: comunicado de inicio de temporada de ciclones 2026 (2-jun-2026)",
  url: "https://ideam.gov.co/sites/default/files/prensa/boletines/2026-06-02/comunicado_de_inicio_de_temporada_mtct_02062026.pdf",
  pais: "CO",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};
const UNGRD_PORTAL: FuenteOficial = {
  nombre: "UNGRD: portal institucional",
  url: "https://portal.gestiondelriesgo.gov.co/",
  pais: "CO",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};
const IFRC_DESLIZAMIENTOS: FuenteOficial = {
  nombre: "IFRC: mensajes clave, corrimientos de tierras y flujos de escombros",
  // URL candidata: el texto se leyó pero el archivo exacto no se confirmó (08, fuente S20).
  url: "https://preparecenter.org/wp-content/sites/default/files/guia_de_sensibilizacion_y_educacion_publica_mensajes_claves-espa.pdf",
  pais: "INTERNACIONAL",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};
const GDACS: FuenteOficial = {
  nombre: "GDACS: sistema global de alerta y coordinación de desastres",
  url: "https://www.gdacs.org/About/overview.aspx",
  pais: "INTERNACIONAL",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};
const USGS_SISMOS: FuenteOficial = {
  nombre: "USGS: feeds de sismos (GeoJSON)",
  url: "https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php",
  pais: "US",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
};

/** Ready.gov es de EE. UU.: sirve de referencia, sus cifras y umbrales NO se trasplantan a Colombia. */
const listoGov = (tema: string, ruta: string): FuenteOficial => ({
  nombre: `Ready.gov: ${tema}`,
  url: `https://www.ready.gov/${ruta}`,
  pais: "US",
  tipoAcceso: "pagina_abierta",
  verificadoEn: CONSULTA,
});
const READY_SISMOS = listoGov("sismos", "earthquakes");
const READY_TSUNAMIS = listoGov("tsunamis", "tsunamis");
const READY_INUNDACIONES = listoGov("inundaciones", "floods");
const READY_DESLIZAMIENTOS = listoGov("deslizamientos y flujos de escombros", "landslides-debris-flow");
const READY_VOLCANES = listoGov("volcanes", "volcanoes");
const READY_HURACANES = listoGov("huracanes", "hurricanes");
const READY_INCENDIOS = listoGov("incendios forestales", "wildfires");
const READY_SEQUIA = listoGov("sequía", "drought");
const READY_CALOR = listoGov("calor extremo", "heat");
const READY_INVIERNO = listoGov("clima invernal", "winter-weather");
const READY_TORMENTAS = listoGov("tormentas eléctricas y rayos", "thunderstorms-lightning");
const AVALANCHE_ORG: FuenteOficial = {
  nombre: "Avalanche.org: servicios de avalanchas de EE. UU.",
  url: "https://avalanche.org/",
  pais: "US",
  tipoAcceso: "no_verificada",
  verificadoEn: null,
};

/** Atajo: un mensaje siempre nace en borrador y con la fecha de consulta de la ronda. */
const mensaje = (texto: string, fuente: FuenteOficial, origen: "CO" | "EXTRANJERA"): MensajeAutoridad => ({
  texto,
  fuenteUrl: fuente.url,
  fechaConsulta: CONSULTA,
  origen,
  estado: "borrador",
});

/**
 * Las fichas. El tipo `Record<IdAmenaza, …>` hace que añadir un id sin ficha NO compile.
 *
 * Por qué hay tantas listas vacías: "no se encontró" se escribe como lista vacía y NO se llena con
 * lo que suena razonable. Una sequía sin mensajes es honesto (Ready.gov solo cubre ahorro de agua,
 * 08 §4.9); una sequía con un consejo de salud inventado es un riesgo.
 */
export const CATALOGO_AMENAZAS: Readonly<Record<IdAmenaza, FichaAmenaza>> = {
  SISMO: {
    patrones: ["P1", "P4"],
    perfilesTemporales: ["SUBITO"],
    categoriasTipicas: ["RESCATE_BUSQUEDA", "MEDICO", "REFUGIO", "AGUA_POTABLE", "COMUNICACION"],
    categoriasNuevasPropuestas: [],
    modalidadesAtrapamiento: ["ESCOMBROS_ESTRUCTURA"],
    fuentesOficiales: [SGC_SISMO_PREPARATIVOS, SGC_SISMOS, READY_SISMOS, USGS_SISMOS, GDACS],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Geo",
    mensajes: [
      mensaje(
        "Si quedas atrapado, envía un mensaje de texto o golpea una tubería o una pared para que te oigan.",
        READY_SISMOS,
        "EXTRANJERA",
      ),
      mensaje(
        "Cúbrete la boca con la camisa y usa un silbato en vez de gritar.",
        READY_SISMOS,
        "EXTRANJERA",
      ),
    ],
  },
  TSUNAMI: {
    patrones: ["P1", "P2"],
    perfilesTemporales: ["SUBITO", "ANUNCIADO"], // local: minutos; regional o lejano: horas
    categoriasTipicas: ["RESCATE_BUSQUEDA", "MEDICO", "REFUGIO", "AGUA_POTABLE"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA"],
    modalidadesAtrapamiento: ["AGUA_ATRAPADO", "ESCOMBROS_ESTRUCTURA"],
    fuentesOficiales: [SGC_TSUNAMI, DIMAR_PROTOCOLO_TSUNAMI, READY_TSUNAMIS],
    aplicaA: { CO: "alta", mundo: true }, // alta en el Pacífico; Caribe posible pero sin registros (08 §4.2)
    categoriaCAP: "Geo",
    mensajes: [
      mensaje(
        "Si sientes un sismo fuerte, ves que el mar se retira o crece de repente, o oyes un ruido extraño del mar, evacúa por tu cuenta aunque todavía no haya aviso oficial.",
        SGC_TSUNAMI,
        "CO",
      ),
    ],
  },
  INUNDACION: {
    patrones: ["P2", "P4"],
    perfilesTemporales: ["ANUNCIADO"],
    categoriasTipicas: ["REFUGIO", "AGUA_POTABLE", "HIGIENE", "MEDICO", "ALIMENTOS"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA", "ANIMALES", "LIMPIEZA_ESCOMBROS"],
    modalidadesAtrapamiento: ["AGUA_ATRAPADO", "VEHICULO"],
    fuentesOficiales: [IDEAM_FEWS, READY_INUNDACIONES, GDACS],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Met",
    mensajes: [
      mensaje("No camines, nades ni conduzcas en agua de inundación.", READY_INUNDACIONES, "EXTRANJERA"),
      mensaje(
        "Si quedas atrapado en un edificio, sube al nivel más alto; al techo solo si es necesario, y hazte ver para que te encuentren.",
        READY_INUNDACIONES,
        "EXTRANJERA",
      ),
    ],
  },
  AVENIDA_TORRENCIAL: {
    patrones: ["P1"],
    perfilesTemporales: ["SUBITO"],
    categoriasTipicas: ["RESCATE_BUSQUEDA", "MEDICO", "REFUGIO", "AGUA_POTABLE", "ALIMENTOS"],
    categoriasNuevasPropuestas: ["LIMPIEZA_ESCOMBROS"],
    modalidadesAtrapamiento: ["MOVIMIENTO_MASA_LODO", "AGUA_ATRAPADO", "VEHICULO"],
    fuentesOficiales: [SGC_AVENIDAS, IDEAM_FEWS, READY_DESLIZAMIENTOS, IFRC_DESLIZAMIENTOS],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Met",
    // En Colombia "avalancha" suele significar esto, no nieve: el triage debe mapearla aquí (08 §4.4).
    mensajes: [
      mensaje(
        "Si estás en el camino de la crecida, sube por la ladera lo más rápido que puedas.",
        READY_DESLIZAMIENTOS,
        "EXTRANJERA",
      ),
    ],
  },
  DESLIZAMIENTO: {
    patrones: ["P1", "P4"],
    perfilesTemporales: ["SUBITO"],
    categoriasTipicas: ["RESCATE_BUSQUEDA", "MEDICO", "REFUGIO", "ALIMENTOS"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA"],
    modalidadesAtrapamiento: ["MOVIMIENTO_MASA_LODO"],
    fuentesOficiales: [SGC_PORTAL, IDEAM_PORTAL, READY_DESLIZAMIENTOS, IFRC_DESLIZAMIENTOS],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Geo",
    mensajes: [
      mensaje(
        "Si hay personas heridas o atrapadas, avisa a los rescatistas donde están y no entres a la zona.",
        READY_DESLIZAMIENTOS,
        "EXTRANJERA",
      ),
      mensaje(
        "Durante tormentas que puedan provocar un deslizamiento, procura mantenerte despierto: muchas muertes ocurren mientras la gente duerme.",
        READY_DESLIZAMIENTOS,
        "EXTRANJERA",
      ),
    ],
  },
  ERUPCION_VOLCANICA: {
    patrones: ["P2", "P4"],
    perfilesTemporales: ["ANUNCIADO"],
    categoriasTipicas: ["REFUGIO", "AGUA_POTABLE", "MEDICO"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA", "ANIMALES", "LIMPIEZA_ESCOMBROS"],
    modalidadesAtrapamiento: ["MOVIMIENTO_MASA_LODO", "ESCOMBROS_ESTRUCTURA"],
    fuentesOficiales: [SGC_VOLCANES, READY_VOLCANES],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Geo",
    mensajes: [
      mensaje("No subas al techo a quitar la ceniza.", READY_VOLCANES, "EXTRANJERA"),
      mensaje(
        "Para la ceniza usa una mascarilla N95 certificada; la de tela es solo el último recurso.",
        READY_VOLCANES,
        "EXTRANJERA",
      ),
      mensaje("Sigue las órdenes de evacuación de las autoridades.", READY_VOLCANES, "EXTRANJERA"),
    ],
  },
  CICLON_TROPICAL: {
    patrones: ["P2", "P4"],
    perfilesTemporales: ["ANUNCIADO"],
    categoriasTipicas: ["REFUGIO", "AGUA_POTABLE", "ALIMENTOS", "COMUNICACION", "MEDICO"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA", "ENERGIA", "ANIMALES", "LIMPIEZA_ESCOMBROS"],
    modalidadesAtrapamiento: ["AGUA_ATRAPADO", "ESCOMBROS_ESTRUCTURA"],
    fuentesOficiales: [IDEAM_CICLONES, READY_HURACANES, GDACS],
    aplicaA: { CO: "media", mundo: true }, // Caribe e islas; huracán, tifón y ciclón son el mismo fenómeno
    categoriaCAP: "Met",
    mensajes: [
      mensaje(
        "Un solo sistema es suficiente para causar impactos significativos, así que no te confíes por el tamaño.",
        IDEAM_CICLONES,
        "CO",
      ),
      mensaje("Si ordenan evacuar, hazlo de inmediato.", READY_HURACANES, "EXTRANJERA"),
    ],
  },
  INCENDIO_FORESTAL: {
    patrones: ["P2", "P4"],
    perfilesTemporales: ["ANUNCIADO"],
    categoriasTipicas: ["MEDICO", "REFUGIO", "AGUA_POTABLE"],
    categoriasNuevasPropuestas: ["EVACUACION_ASISTIDA", "ANIMALES"],
    modalidadesAtrapamiento: ["FUEGO_HUMO"],
    fuentesOficiales: [IDEAM_PORTAL, UNGRD_PORTAL, READY_INCENDIOS],
    aplicaA: { CO: "alta", mundo: true },
    categoriaCAP: "Fire",
    mensajes: [
      mensaje("Si ordenan evacuar, hazlo de inmediato.", READY_INCENDIOS, "EXTRANJERA"),
      mensaje(
        "Si quedas atrapado, llama al número local de emergencia, di dónde estás y enciende las luces para que te encuentren.",
        READY_INCENDIOS,
        "EXTRANJERA",
      ),
    ],
  },
  TORMENTA_SEVERA: {
    patrones: ["P1"],
    perfilesTemporales: ["SUBITO"],
    categoriasTipicas: ["REFUGIO", "MEDICO", "COMUNICACION"],
    categoriasNuevasPropuestas: ["ENERGIA", "LIMPIEZA_ESCOMBROS"],
    modalidadesAtrapamiento: ["ESCOMBROS_ESTRUCTURA", "VEHICULO"],
    fuentesOficiales: [IDEAM_PORTAL, READY_TORMENTAS],
    aplicaA: { CO: "alta", mundo: true }, // frecuente, de poca gravedad por evento
    categoriaCAP: "Met",
    mensajes: [
      mensaje("Cuando truene, entra a un edificio o a un carro con techo.", READY_TORMENTAS, "EXTRANJERA"),
      mensaje("No conduzcas por vías inundadas.", READY_TORMENTAS, "EXTRANJERA"),
    ],
  },
  SEQUIA: {
    patrones: ["P3"],
    perfilesTemporales: ["LENTO"],
    categoriasTipicas: ["AGUA_POTABLE", "ALIMENTOS", "MEDICO", "HIGIENE"],
    categoriasNuevasPropuestas: ["ANIMALES"],
    modalidadesAtrapamiento: [],
    fuentesOficiales: [IDEAM_PORTAL, READY_SEQUIA],
    aplicaA: { CO: "media", mundo: true },
    categoriaCAP: "NO_VERIFICADO",
    // Sin mensajes a propósito: Ready.gov solo cubre ahorro de agua, no salud ni alimentos (08 §4.9).
    mensajes: [],
  },
  OLA_DE_CALOR: {
    patrones: ["P3"],
    perfilesTemporales: ["LENTO"],
    categoriasTipicas: ["MEDICO", "AGUA_POTABLE"],
    categoriasNuevasPropuestas: ["PROTECCION_TERMICA", "ENERGIA"],
    modalidadesAtrapamiento: ["VEHICULO", "ENCERRADO"],
    fuentesOficiales: [READY_CALOR],
    // IDEAM no tiene definición oficial hallada de "ola de calor": no se afirma que aplique (08 §4.10).
    aplicaA: { CO: "no_verificado", mundo: true },
    categoriaCAP: "Met",
    // Los umbrales de Ready.gov son en grados Fahrenheit y de EE. UU.: no sirven para el trópico.
    mensajes: [
      mensaje("Nunca dejes a niños ni a mascotas dentro de un carro cerrado.", READY_CALOR, "EXTRANJERA"),
    ],
  },
  OLA_DE_FRIO: {
    patrones: ["P3"],
    perfilesTemporales: ["LENTO"],
    categoriasTipicas: ["REFUGIO", "MEDICO", "ALIMENTOS"],
    categoriasNuevasPropuestas: ["PROTECCION_TERMICA", "ENERGIA"],
    modalidadesAtrapamiento: ["VEHICULO"],
    fuentesOficiales: [IDEAM_PORTAL, READY_INVIERNO],
    aplicaA: { CO: "media", mundo: true }, // heladas en tierras altas
    categoriaCAP: "Met",
    mensajes: [
      mensaje(
        "Si usas un generador, ponlo solo al aire libre y lejos de las ventanas: produce monóxido de carbono.",
        READY_INVIERNO,
        "EXTRANJERA",
      ),
    ],
  },
  AVALANCHA_NIEVE: {
    patrones: ["P1"],
    perfilesTemporales: ["SUBITO"],
    categoriasTipicas: ["RESCATE_BUSQUEDA", "MEDICO", "REFUGIO"],
    categoriasNuevasPropuestas: [],
    modalidadesAtrapamiento: ["NIEVE"],
    fuentesOficiales: [AVALANCHE_ORG],
    aplicaA: { CO: "no_verificado", mundo: true },
    categoriaCAP: "NO_VERIFICADO",
    mensajes: [],
  },
  // INCENDIO conserva su sentido actual (genérico, no forestal); lo forestal es INCENDIO_FORESTAL.
  INCENDIO: {
    patrones: [],
    perfilesTemporales: [],
    categoriasTipicas: [],
    categoriasNuevasPropuestas: [],
    modalidadesAtrapamiento: ["FUEGO_HUMO", "ENCERRADO"],
    fuentesOficiales: [],
    aplicaA: { CO: "no_verificado", mundo: true },
    categoriaCAP: "Fire",
    mensajes: [],
  },
  // OTRO exige descripción en texto y revisión humana de reclasificación (08 §4.14).
  OTRO: {
    patrones: [],
    perfilesTemporales: [],
    categoriasTipicas: [],
    categoriasNuevasPropuestas: [],
    modalidadesAtrapamiento: ["OTRA"],
    fuentesOficiales: [],
    aplicaA: { CO: "no_verificado", mundo: true },
    categoriaCAP: "Other",
    mensajes: [],
  },
};

/** Todos los ids del catálogo, en el orden en que se declararon. */
export const IDS_AMENAZA = Object.keys(CATALOGO_AMENAZAS) as IdAmenaza[];

/** "vigente" = ya es valor de `TipoIncidente`; "propuesto" = espera la migración M3a (T10.7). */
export function estadoEnModelo(id: IdAmenaza): "vigente" | "propuesto" {
  return (TIPOS_INCIDENTE as readonly string[]).includes(id) ? "vigente" : "propuesto";
}

export function fichaDeAmenaza(id: IdAmenaza): FichaAmenaza {
  return CATALOGO_AMENAZAS[id];
}

/**
 * Plazo máximo, en días, para volver a abrir una fuente antes de que cuente como vencida.
 * DECISIÓN PENDIENTE D-A6 de Cristian: ni el informe 08 ni la propuesta 13 dan una cifra, y este
 * archivo no la inventa. Mientras sea `null`, el test de caducidad sobre el catálogo real queda
 * desactivado; al fijar el número se activa solo.
 */
export const PLAZO_REVERIFICACION_DIAS: number | null = null;

/**
 * Fuentes cuya última verificación es más vieja que el plazo (función pura: el reloj entra por
 * parámetro para poder probarla). Las fuentes nunca abiertas (`verificadoEn: null`) no "caducan":
 * ya están marcadas como no verificadas y el catálogo no finge lo contrario.
 */
export function fuentesVencidas(
  ahora: Date,
  plazoDias: number,
  catalogo: Readonly<Record<string, FichaAmenaza>> = CATALOGO_AMENAZAS,
): Array<{ id: string; url: string; verificadoEn: string }> {
  const msPorDia = 24 * 60 * 60 * 1000;
  const vencidas: Array<{ id: string; url: string; verificadoEn: string }> = [];
  for (const [id, ficha] of Object.entries(catalogo)) {
    for (const fuente of ficha.fuentesOficiales) {
      if (fuente.verificadoEn === null) continue;
      const edadDias = (ahora.getTime() - new Date(`${fuente.verificadoEn}T00:00:00Z`).getTime()) / msPorDia;
      if (edadDias > plazoDias) vencidas.push({ id, url: fuente.url, verificadoEn: fuente.verificadoEn });
    }
  }
  return vencidas;
}
