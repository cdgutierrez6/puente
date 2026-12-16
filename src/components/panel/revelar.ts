/**
 * Interpretación de la respuesta de POST /api/panel/revelar. Aparte del componente para poder
 * probar la tabla de mensajes sin DOM.
 *
 * La ruta responde de DOS formas: `{ data: ResultadoRevelacion }` (el caso de negocio, con 200,
 * 403, 410 o 429) o `{ error: string }` (sesión vencida, validación, y el 429/503 del limitador
 * de transporte). Tratar ambas como `data` —lo que hacía antes el componente— mostraba "no
 * disponible" para un simple corte de red y escondía que la sesión había vencido.
 */

export type ResultadoRevelar =
  | { ok: true; tipo: "MEDIADO"; relaySessionId: string; urlHiloPanel: string }
  | { ok: true; tipo: "DIRECTO"; telefono: string; direccionExacta: string | null }
  | { ok: false; mensaje: string };

export const MENSAJES_REVELAR: Record<string, string> = {
  SIN_RECLAMO_ACTIVO: "Reclama la necesidad primero para ver el contacto.",
  NIVEL_INSUFICIENTE: "Tu organización no tiene nivel para ver el contacto directo.",
  LIMITE_COSECHA: "Demasiadas consultas de contacto en poco tiempo. Espera un momento.",
  PII_PURGADA: "El contacto ya no está disponible.",
  CONSENTIMIENTO_RETIRADO: "La persona retiró su consentimiento; el contacto ya no está disponible.",
  CASO_NO_VERIFICADO: "Un coordinador debe verificar el caso antes de ver el contacto.",
};

const MENSAJE_SESION = "Tu sesión ya no es válida. Vuelve a ingresar.";
const MENSAJE_LIMITE = "Demasiadas consultas. Espera un momento e inténtalo de nuevo.";
const MENSAJE_GENERICO = "No se pudo obtener el contacto. Inténtalo de nuevo.";
const MENSAJE_NO_DISPONIBLE = "El contacto no está disponible.";

export function interpretarRespuestaRevelar(status: number, cuerpo: unknown): ResultadoRevelar {
  const data = (cuerpo as { data?: unknown } | null)?.data as
    | { ok?: boolean; tipo?: string; motivo?: string }
    | undefined;

  if (data?.ok === true && (data.tipo === "MEDIADO" || data.tipo === "DIRECTO")) {
    return data as ResultadoRevelar;
  }
  if (data?.ok === false && typeof data.motivo === "string") {
    return { ok: false, mensaje: MENSAJES_REVELAR[data.motivo] ?? MENSAJE_NO_DISPONIBLE };
  }
  if (status === 401) return { ok: false, mensaje: MENSAJE_SESION };
  if (status === 429 || status === 503) return { ok: false, mensaje: MENSAJE_LIMITE };
  return { ok: false, mensaje: MENSAJE_GENERICO };
}
