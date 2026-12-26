import { REGISTROS_EMERGENCIA } from "./registros";
import { RESPALDO_GLOBAL, type CodigoPais, type EmergencyNumberRecord } from "./tipos";

export const AVISO_SIN_CERTEZA =
  "No tenemos confirmado el número de emergencias de este lugar. Prueba el 112 o el 911: suelen funcionar en el celular aunque no estés en tu país de origen. Si no conectan, pregunta a alguien del lugar.";

export const AVISO_NUMERO_SIN_CURAR =
  "Este número no ha sido confirmado por una persona de Puente. Si no conecta, prueba el 112 o el 911.";

export type NumerosParaMostrar =
  /** Número local confirmado (confianza alta): va solo, sin respaldo. */
  | { estado: "confirmado"; registro: EmergencyNumberRecord }
  /** Número local sin curar (media): se muestra primero, con aviso y respaldo. */
  | { estado: "sin-curar"; registro: EmergencyNumberRecord; aviso: string; respaldoGlobal: readonly string[] }
  /** Sin dato fiable (baja, desconocida o país no registrado): bloque "sin certeza", sin número local. */
  | { estado: "sin-certeza"; aviso: string; respaldoGlobal: readonly string[] };

const normalizar = (iso2: string) => iso2.trim().toUpperCase();

/**
 * Decide qué mostrar. Recibe el país de la UBICACIÓN DEL EVENTO (o null si no se conoce): no hay
 * parámetro de idioma a propósito. Un turista francófono en Colombia ve la UI en `fr` y el 123.
 */
export function resolverNumerosEmergencia(
  paisDelEvento: CodigoPais | null | undefined,
  registros: readonly EmergencyNumberRecord[] = REGISTROS_EMERGENCIA,
): NumerosParaMostrar {
  const registro = paisDelEvento ? registros.find((r) => r.iso2 === normalizar(paisDelEvento)) : undefined;
  if (registro?.confianza === "alta") return { estado: "confirmado", registro };
  if (registro?.confianza === "media") {
    // El respaldo no repite el número local (un país cuyo número ya es 112 o 911).
    const respaldoGlobal = RESPALDO_GLOBAL.filter((n) => n !== registro.numeroPrincipal);
    return { estado: "sin-curar", registro, aviso: AVISO_NUMERO_SIN_CURAR, respaldoGlobal };
  }
  return { estado: "sin-certeza", aviso: AVISO_SIN_CERTEZA, respaldoGlobal: RESPALDO_GLOBAL };
}

/** Registros cuya revisión ya venció a `hoy` (AAAA-MM-DD). Los consume el job de vigencia. */
export function registrosVencidos(hoy: string, registros: readonly EmergencyNumberRecord[] = REGISTROS_EMERGENCIA) {
  return registros.filter((r) => r.proximaRevision <= hoy);
}

/**
 * El número que se ofrece PRIMERO, sea cual sea el bloque: el local si lo hay; sin certeza, el
 * primero del respaldo global (112). Una sola fuente de verdad para /sos y para el shell, que no
 * deben contradecirse sobre a qué número llamar.
 */
export function numeroPrincipalParaMostrar(numeros: NumerosParaMostrar): string {
  return numeros.estado === "sin-certeza" ? numeros.respaldoGlobal[0] : numeros.registro.numeroPrincipal;
}
