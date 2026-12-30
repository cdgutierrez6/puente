import { CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO } from "@/lib/almacen-seguimiento";
import type { EstadoUbicacion } from "../../lib/geoloc/useUbicacion";
import type { ResultadoSolicitud } from "../solicitar/Confirmacion";
import { errorDeRed, interpretarError, type ErrorEnvio } from "../solicitar/validacion";
import { componerTexto } from "./componerTexto";
import { codigoMunicipio, motivoBloqueo, type MotivoBloqueo, type Respuestas } from "./respuestas";

/**
 * Envío del asistente. Habla con el MISMO `POST /api/solicitudes` que el formulario escrito (mismo
 * cuerpo, misma clave de idempotencia): el servidor no sabe qué pantalla lo llamó.
 *
 * Las garantías de seguridad viven AQUÍ, antes de cualquier `fetch`, y se prueban con un `fetch`
 * falso que no debe llamarse:
 *  - fuera de Colombia no se crea ningún caso (invariante 4);
 *  - sin datos reales (PUENTE_MODO=demo) nunca viajan teléfono ni coordenadas; y si el envío de ejemplo
 *    está apagado no hay ni red ni almacenamiento (invariante 1).
 */

/** Lectura de ubicación ya reducida a lo que viaja en el cuerpo. */
export interface UbicacionParaEnviar {
  readonly latitud: number;
  readonly longitud: number;
  readonly radioM: number;
}

/** De la lectura del hook a lo enviable; null si no hay una lectura utilizable. */
export function ubicacionDeEstado(estado: EstadoUbicacion): UbicacionParaEnviar | null {
  if (estado.fase !== "lista" || !estado.resultado.ok) return null;
  const { coordenadas, radioM } = estado.resultado;
  return { latitud: coordenadas.latitud, longitud: coordenadas.longitud, radioM };
}

/** Cuerpo exacto del POST (mismos nombres que el formulario escrito). Solo para un caso real y completo. */
export function armarCuerpo(r: Respuestas, codMpio: string, ubicacion: UbicacionParaEnviar | null) {
  const telefono = r.telefono.trim();
  return {
    // Lo elegido va primero (es lo que lee el triaje); lo escrito solo se añade.
    texto: [componerTexto({ categorias: r.categorias, personas: r.personas, vulnerabilidad: r.vulnerabilidad }), r.detalle.trim()]
      .filter(Boolean)
      .join(" "),
    codMpio,
    viaIntake: r.porOtraPersona ? ("TERCERO" as const) : ("AUTO_REPORTE" as const),
    canal: "WEB" as const,
    consentimiento: r.consentimiento,
    contacto: telefono ? { telefono } : undefined,
    latExacta: ubicacion?.latitud,
    lngExacta: ubicacion?.longitud,
  };
}

export type ResultadoEnvio =
  | { tipo: "no-enviado"; motivo: MotivoBloqueo }
  /** Envío de ejemplo apagado: se muestra la pantalla final sin haber guardado nada. */
  | { tipo: "demo" }
  | { tipo: "enviado"; datos: ResultadoSolicitud }
  | { tipo: "error"; error: ErrorEnvio };

interface DependenciasEnvio {
  modoDemo: boolean;
  /** Sin datos reales, pero el servidor SÍ recibe solicitudes ficticias. Por defecto, apagado. */
  enviaEjemplo?: boolean;
  idempotencyKey: string;
  ubicacion: UbicacionParaEnviar | null;
  /** Inyectable para probar sin red. */
  fetchFn?: typeof fetch;
}

export async function enviarSolicitud(r: Respuestas, deps: DependenciasEnvio): Promise<ResultadoEnvio> {
  const motivo = motivoBloqueo(r, deps.modoDemo);
  if (motivo) return { tipo: "no-enviado", motivo };
  if (deps.modoDemo && !deps.enviaEjemplo) return { tipo: "demo" };
  // Sin datos reales se descartan aquí aunque el estado los trajera (la pantalla no los pide).
  const respuestas = deps.modoDemo ? { ...r, telefono: "", porOtraPersona: false } : r;
  const ubicacion = deps.modoDemo ? null : deps.ubicacion;

  const codMpio = codigoMunicipio(r);
  // motivoBloqueo ya lo garantizó; se vuelve a comprobar para no depender de esa cadena de llamadas.
  if (!codMpio) return { tipo: "no-enviado", motivo: "sin-municipio" };

  const llamar = deps.fetchFn ?? fetch;
  try {
    const resp = await llamar("/api/solicitudes", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": deps.idempotencyKey },
      body: JSON.stringify(armarCuerpo(respuestas, codMpio, ubicacion)),
    });
    const cuerpo: unknown = await resp.json().catch(() => null);
    if (!resp.ok) return { tipo: "error", error: interpretarError(resp.status, cuerpo) };
    return { tipo: "enviado", datos: (cuerpo as { data: ResultadoSolicitud }).data };
  } catch {
    return { tipo: "error", error: errorDeRed() };
  }
}

/**
 * Las claves viven en `@/lib/almacen-seguimiento` (única fuente, compartida con el formulario
 * escrito y con "Mi caso"). Se reexportan para que este módulo y sus pruebas sigan importándolas de aquí.
 */
export { CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO };

/** El enlace de seguimiento es la credencial para volver al caso; se guarda en este dispositivo. */
export function guardarCredenciales(datos: ResultadoSolicitud, almacen: Pick<Storage, "setItem">): void {
  try {
    almacen.setItem(CLAVE_ULTIMO_CASO, datos.casoId);
    if (datos.seguimientoToken) almacen.setItem(CLAVE_SEGUIMIENTO, datos.seguimientoToken);
  } catch {
    /* almacenamiento no disponible: no es crítico */
  }
}
