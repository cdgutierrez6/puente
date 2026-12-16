/**
 * Fuentes de los consejos en BORRADOR de la v1 (T10.14).
 *
 * Todas las URLs y fechas salen de la tabla 1.2 del informe 10b (consultadas allí el 2026-12-15).
 * Quien escribió este archivo NO las abrió: por eso viven aquí y no en `../../fuentes.ts`
 * (el registro oficial, hoy vacío a propósito). Pasan al registro oficial solo cuando una persona
 * abre cada enlace, confirma que dice lo que el consejo afirma y el job semanal de enlaces los vigila.
 *
 * Fuera a propósito (no se registran, no se citan de memoria):
 *  - UNGRD, guía de sismo (F1): el juez 14 no pudo abrirla.
 *  - DIMAR (P-14) e IDIGER/bogota.gov.co (P-13): su dominio no está en la lista blanca de `fuentes.ts`;
 *    añadirlo es una decisión editorial (DECISION PENDIENTE).
 *  - Circular UNGRD 085 (S-01) y demás "S-xx": solo se vieron en resúmenes de buscador.
 */
import type { Fuente, FuenteRef } from "../../tipos";

/** Fecha en que el informe 10b dice haber consultado las páginas. Se revalida al registrarlas. */
const CONSULTA_10B = "2026-12-15";

/** Ids estables: los consejos los referencian por aquí para que un typo no deje una fuente colgando. */
export const ID_FUENTE = {
  READY_TERREMOTOS: "F-READY-TERREMOTOS",
  READY_INUNDACIONES: "F-READY-INUNDACIONES",
  READY_INCENDIOS: "F-READY-INCENDIOS",
  READY_TSUNAMIS: "F-READY-TSUNAMIS",
  READY_VOLCANES: "F-READY-VOLCANES",
  READY_DESLIZAMIENTOS: "F-READY-DESLIZAMIENTOS",
  IFRC_PAPE: "F-IFRC-PAPE-2",
  IFRC_CORRIMIENTOS: "F-IFRC-PAPE-CORRIMIENTOS",
  SGC_SISMO: "F-SGC-SISMO-PREPARATIVOS",
  SGC_TSUNAMI: "F-SGC-TSUNAMI-RIESGO",
  SGC_VOLCANES: "F-SGC-VOLCANES-ALERTA",
  CDC_DESLIZAMIENTOS: "F-CDC-DESLIZAMIENTOS",
  CDC_AGUA: "F-CDC-AGUA-EMERGENCIAS",
} as const;

type Id = (typeof ID_FUENTE)[keyof typeof ID_FUENTE];

/** Referencia corta a una fuente desde un consejo. */
export const ref = (fuenteId: Id): FuenteRef => ({ fuenteId });

const ready = (id: Id, titulo: string, url: string, fechaDocumento: string): Fuente => ({
  id,
  entidad: "FEMA / Ready.gov",
  titulo,
  url,
  tipo: "primaria",
  paisEmisor: "US",
  fechaDocumento,
  fechaConsulta: CONSULTA_10B,
});

export const FUENTES_GUIAS_V1: readonly Fuente[] = [
  ready(ID_FUENTE.READY_TERREMOTOS, "Ready.gov: terremotos", "https://www.ready.gov/earthquakes", "2026-09-09"),
  ready(ID_FUENTE.READY_INUNDACIONES, "Ready.gov: inundaciones", "https://www.ready.gov/floods", "2026-12-14"),
  ready(ID_FUENTE.READY_INCENDIOS, "Ready.gov: incendios forestales", "https://www.ready.gov/wildfires", "2026-11-18"),
  ready(ID_FUENTE.READY_TSUNAMIS, "Ready.gov: tsunamis", "https://www.ready.gov/tsunamis", "2026-05-11"),
  ready(ID_FUENTE.READY_VOLCANES, "Ready.gov: volcanes", "https://www.ready.gov/volcanoes", "2026-05-11"),
  ready(
    ID_FUENTE.READY_DESLIZAMIENTOS,
    "Ready.gov: deslizamientos y flujos de escombros",
    "https://www.ready.gov/landslides-debris-flow",
    "2026-05-11",
  ),
  {
    id: ID_FUENTE.IFRC_PAPE,
    entidad: "IFRC",
    titulo: "Federación Internacional de la Cruz Roja: Mensajes clave de PAPE 2.0 (versión en español; el inglés se leyó en el original)",
    url: "https://www.ifrc.org/sites/default/files/2021-08/PAPE-2.0-Spanish_lowres.pdf",
    tipo: "primaria",
    // La IFRC es internacional (sede en Ginebra): "CH" es una convención, no un país de aplicación.
    paisEmisor: "CH",
    fechaDocumento: "2018-01-01",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.IFRC_CORRIMIENTOS,
    entidad: "IFRC",
    titulo: "IFRC: PAPE, corrimientos de tierras y flujos de escombros (mensajes clave)",
    url: "https://www.ifrc.org/sites/default/files/2026-06/PAPE_2.0_ES_CORRIMIENTOS-DE-TIERRAS-Y-FLUJOS-DE-ESCOMBROS_Key_messages.pdf",
    tipo: "primaria",
    paisEmisor: "CH",
    fechaDocumento: "2025-10-01",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.SGC_SISMO,
    entidad: "SGC",
    titulo: "Servicio Geológico Colombiano: Información de preparativos ante un sismo",
    url: "https://www2.sgc.gov.co/Noticias/Paginas/Informaci%C3%B3n-de-preparativos-ante-un-Sismo.aspx",
    tipo: "primaria",
    paisEmisor: "CO",
    fechaDocumento: "2019-01-31",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.SGC_TSUNAMI,
    entidad: "SGC",
    titulo: "Servicio Geológico Colombiano: Colombia es un país en riesgo de tsunamis",
    url: "https://www2.sgc.gov.co/Noticias/Paginas/Colombia-es-un-pais-en-riesgo-de-tsunamis.aspx",
    tipo: "primaria",
    paisEmisor: "CO",
    fechaDocumento: "2023-11-05",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.SGC_VOLCANES,
    entidad: "SGC",
    titulo: "Servicio Geológico Colombiano: Estados de alerta por actividad volcánica",
    url: "https://www2.sgc.gov.co/Paginas/estados-de-alerta-volcanes.aspx",
    tipo: "primaria",
    paisEmisor: "CO",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.CDC_DESLIZAMIENTOS,
    entidad: "CDC",
    titulo: "CDC: Deslizamientos de tierra (en español)",
    url: "https://www.cdc.gov/es/disasters/landslides.html",
    tipo: "primaria",
    paisEmisor: "US",
    fechaDocumento: "2026-08-25",
    fechaConsulta: CONSULTA_10B,
  },
  {
    id: ID_FUENTE.CDC_AGUA,
    entidad: "CDC",
    titulo: "CDC: Agua segura en emergencias",
    url: "https://www.cdc.gov/water-emergency/about/index.html",
    tipo: "primaria",
    paisEmisor: "US",
    fechaDocumento: "2024-09-19",
    fechaConsulta: CONSULTA_10B,
  },
];
