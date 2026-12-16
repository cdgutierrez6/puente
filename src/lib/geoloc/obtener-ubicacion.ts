/**
 * Lectura de ubicación en el navegador, con degradación honesta.
 *
 * Reglas (docs/investigacion-2026-12/02-sos.md §3):
 *  - Solo contexto seguro y primer plano; sin seguimiento continuo: una "foto" y se detiene.
 *  - Se queda con la MEJOR lectura (menor radio) dentro de una ventana corta y apaga el GPS.
 *  - Si no hay precisión suficiente NO se devuelven coordenadas: la UI cae a los selects.
 *  - PRIVACIDAD: este módulo no hace NINGUNA petición de red. Las coordenadas viven en memoria
 *    del cliente; quien las use decide qué enviar (un test vigila que aquí no entre `fetch`).
 *
 * La API de geolocalización se INYECTA para poder probar sin navegador.
 */
import {
  clasificarPrecision,
  politicaDeUso,
  radioParaMostrarM,
  UMBRAL_PRECISA_M,
  type NivelPrecision,
  type PoliticaDeUso,
} from "./precision";

/** Subconjunto de `Geolocation` que usamos (facilita el doble de prueba). */
export interface GeolocationLike {
  watchPosition(
    exito: (pos: PosicionLike) => void,
    error: (err: { code: number }) => void,
    opciones?: { enableHighAccuracy?: boolean; maximumAge?: number; timeout?: number },
  ): number;
  clearWatch(id: number): void;
}

export interface PosicionLike {
  coords: { latitude: number; longitude: number; accuracy: number };
}

export type MotivoSinUbicacion =
  | "contexto-no-seguro"
  | "no-soportado"
  | "permiso-denegado"
  | "no-disponible"
  | "precision-insuficiente"
  | "cancelada";

export interface Coordenadas {
  readonly latitud: number;
  readonly longitud: number;
}

export type ResultadoUbicacion =
  | {
      readonly ok: true;
      /** "precisa" o "aproximada"; nunca "insuficiente" cuando hay coordenadas. */
      readonly nivel: Exclude<NivelPrecision, "insuficiente">;
      readonly coordenadas: Coordenadas;
      /** Radio de precisión en metros, redondeado hacia arriba. Siempre se muestra. */
      readonly radioM: number;
      readonly politica: PoliticaDeUso;
    }
  | {
      readonly ok: false;
      readonly motivo: MotivoSinUbicacion;
      /** Siempre "caer a selects": no hay ubicación utilizable. */
      readonly politica: PoliticaDeUso;
    };

export interface OpcionesUbicacion {
  /** Cuánto buscar una mejor lectura antes de rendirse. Por defecto 20 s (batería). */
  readonly ventanaMs?: number;
  readonly senal?: AbortSignal;
}

export const VENTANA_POR_DEFECTO_MS = 20_000;
const PERMISO_DENEGADO = 1; // GeolocationPositionError.PERMISSION_DENIED

const fallo = (motivo: MotivoSinUbicacion): ResultadoUbicacion => ({
  ok: false,
  motivo,
  politica: politicaDeUso("insuficiente"),
});

/** Convierte la mejor lectura en resultado; si no alcanza el umbral, no expone coordenadas. */
export function resultadoDesdeLectura(pos: PosicionLike | null): ResultadoUbicacion {
  if (!pos) return fallo("no-disponible");
  const { latitude, longitude, accuracy } = pos.coords;
  const nivel = clasificarPrecision(accuracy);
  if (nivel === "insuficiente" || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return fallo("precision-insuficiente");
  }
  return {
    ok: true,
    nivel,
    coordenadas: { latitud: latitude, longitud: longitude },
    radioM: radioParaMostrarM(accuracy),
    politica: politicaDeUso(nivel),
  };
}

function esMejor(candidata: PosicionLike, actual: PosicionLike | null): boolean {
  const a = candidata.coords.accuracy;
  if (!Number.isFinite(a) || a < 0) return false;
  return actual === null || a < actual.coords.accuracy;
}

export function obtenerUbicacion(
  geo: GeolocationLike | undefined,
  contextoSeguro: boolean,
  { ventanaMs = VENTANA_POR_DEFECTO_MS, senal }: OpcionesUbicacion = {},
): Promise<ResultadoUbicacion> {
  if (!contextoSeguro) return Promise.resolve(fallo("contexto-no-seguro"));
  if (!geo) return Promise.resolve(fallo("no-soportado"));
  if (senal?.aborted) return Promise.resolve(fallo("cancelada"));

  return new Promise((resolver) => {
    let mejor: PosicionLike | null = null;
    let terminado = false;
    let idWatch: number | null = null;

    const terminar = (resultado: ResultadoUbicacion) => {
      if (terminado) return;
      terminado = true;
      clearTimeout(temporizador);
      senal?.removeEventListener("abort", alAbortar);
      if (idWatch !== null) geo.clearWatch(idWatch); // apagar el GPS: sin seguimiento continuo
      resolver(resultado);
    };
    const alAbortar = () => terminar(fallo("cancelada"));

    senal?.addEventListener("abort", alAbortar);
    const temporizador = setTimeout(() => terminar(resultadoDesdeLectura(mejor)), ventanaMs);

    idWatch = geo.watchPosition(
      (pos) => {
        if (esMejor(pos, mejor)) mejor = pos;
        // Con precisión suficiente no hace falta seguir gastando batería.
        if (mejor && mejor.coords.accuracy <= UMBRAL_PRECISA_M) terminar(resultadoDesdeLectura(mejor));
      },
      (err) => {
        // Denegado es definitivo. Otros errores (señal, timeout puntual) pueden remediarse
        // dentro de la ventana, así que se espera al temporizador.
        if (err.code === PERMISO_DENEGADO) terminar(fallo("permiso-denegado"));
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10_000 },
    );
    // Si el watch resolvió de forma síncrona antes de tener id, apagarlo ahora.
    if (terminado) geo.clearWatch(idWatch);
  });
}
