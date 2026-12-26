import { LINEAS_EMERGENCIA } from "../informacion";
import type { EmergencyNumberRecord, ServicioEmergencia, TipoServicio } from "./tipos";

/**
 * Colombia se DERIVA de `informacion.ts` (una sola fuente de verdad para los números que ya
 * muestra el sitio). Solo entran los verificados contra la Resolución CRC 5937/2020 (informe 04
 * §2.3): 123, 119, 132 y 144.
 *
 * 112 (Policía) y 125 (Ambulancia) NO se incluyen: la CRC los asigna pero falta que una persona
 * confirme que conectan (decisión D13). Se añaden aquí cuando se confirmen, no antes.
 */
const TIPO_POR_NUMERO_CO: Readonly<Record<string, TipoServicio>> = {
  "123": "general",
  "119": "bomberos",
  "132": "socorro",
  "144": "socorro",
};

export const NUMEROS_CO_VERIFICADOS_CRC = Object.keys(TIPO_POR_NUMERO_CO);

function serviciosColombia(): ServicioEmergencia[] {
  return LINEAS_EMERGENCIA.filter((l) => l.numero in TIPO_POR_NUMERO_CO).map((l) => ({
    tipo: TIPO_POR_NUMERO_CO[l.numero],
    numero: l.numero,
    etiqueta: l.nombre,
  }));
}

const COLOMBIA: EmergencyNumberRecord = {
  iso2: "CO",
  numeroPrincipal: "123",
  servicios: serviciosColombia(),
  confianza: "alta",
  fuentePrimariaUrl: "https://cancilleria.gov.co/sites/default/files/Normograma/docs/resolucion_crc_5937_2020.htm",
  fechaConsulta: "2026-12-15",
  // Lectura de la fuente primaria; la vigencia posterior a 2020 sigue sin confirmar por un abogado.
  verificadoPor: "Investigación 2026-12 (informe 04): lectura de la Resolución CRC 5937/2020, Anexo 6.3",
  proximaRevision: "2027-06-15",
};

/**
 * Número de otro país leído de la página oficial de su gobierno. Va con confianza "media" a
 * propósito: lo leyó un agente, no una persona de Puente, así que la pantalla muestra el número local
 * primero CON el aviso y los de respaldo (112 y 911). Quien lo confirme a mano lo sube a "alta".
 * Agregar un país exige su fuente oficial: sin ella, el país sigue en "sin certeza".
 */
function deFuenteOficial(iso2: string, numero: string, fuentePrimariaUrl: string): EmergencyNumberRecord {
  return {
    iso2,
    numeroPrincipal: numero,
    servicios: [{ tipo: "general", numero, etiqueta: "Número de emergencias" }],
    confianza: "media",
    fuentePrimariaUrl,
    fechaConsulta: "2026-12-26",
    verificadoPor: "Lectura de la página oficial por un agente; falta la confirmación de una persona",
    proximaRevision: "2027-06-26",
  };
}

/**
 * Registros curados a mano (Colombia) y leídos de fuente oficial (el resto). Los sembrados desde
 * libphonenumber se generan con `scripts/emergencia/sembrar-libphonenumber.ts` y se incorporarán
 * cuando se revisen.
 */
export const REGISTROS_EMERGENCIA: readonly EmergencyNumberRecord[] = [
  COLOMBIA,
  // "Sistema de Emergencias 9-1-1, tiene cobertura en todo el territorio Nacional".
  deFuenteOficial("CR", "911", "https://911.go.cr/"),
  // "Llamar al número único de emergencias 911".
  deFuenteOficial("EC", "911", "https://www.gob.ec/ecu-911/tramites/solicitud-atencion-emergencia-traves-diferentes-mecanismos-alerta"),
  // "En España el número general de acceso a los servicios de urgencia es el 112."
  deFuenteOficial("ES", "112", "https://administracion.gob.es/tu-espacio-europeo/derechos-obligaciones/ciudadanos/asistencia-sanitaria/numeros-urgencia"),
  // Secretariado Ejecutivo (SEGOB): emergencias 9-1-1 nacional.
  deFuenteOficial("MX", "911", "https://www.gob.mx/911"),
];
