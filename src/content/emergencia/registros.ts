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
 * Registros curados a mano. Los sembrados desde libphonenumber (confianza media) se generan con
 * `scripts/emergencia/sembrar-libphonenumber.ts` y se incorporarán cuando se revisen.
 */
export const REGISTROS_EMERGENCIA: readonly EmergencyNumberRecord[] = [COLOMBIA];
