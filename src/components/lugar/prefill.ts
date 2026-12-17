import { clasificarPrecision } from "@/lib/geoloc/precision";
import type { OpcionLugar } from "./tipos";

/**
 * Prefill por ubicación, resuelto 100 % EN EL DISPOSITIVO.
 *
 * Por qué local: las coordenadas de quien pide ayuda NO pueden ir a ningún geocodificador externo
 * (invariante del plan, T3.3). Aquí solo se compara la lectura del GPS con centros que ya están en
 * memoria; no hay red en este archivo (lo vigila `sin-red.test.ts`).
 *
 * Es una SUGERENCIA, no una elección: el centro de un municipio no dice si estás dentro de él, así
 * que la interfaz pregunta "¿es este?" y nunca lo marca sola.
 */

/** Más lejos que esto el centro más cercano ya no dice nada útil sobre dónde estás. */
export const DISTANCIA_MAXIMA_PREFILL_KM = 40;

const RADIO_TIERRA_KM = 6371;
const aRadianes = (grados: number) => (grados * Math.PI) / 180;

export interface UbicacionLocal {
  readonly lat: number;
  readonly lng: number;
  /** Radio de incertidumbre en metros (`coords.accuracy`). Sin él no se presume precisión. */
  readonly radioM: number | null | undefined;
}

/** Distancia entre dos puntos en km (haversine). */
export function distanciaKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = aRadianes(b.lat - a.lat);
  const dLng = aRadianes(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(aRadianes(a.lat)) * Math.cos(aRadianes(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const coordenadaValida = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/**
 * El lugar cuyo centro está más cerca de la ubicación, o `null` si no se debe sugerir nada:
 * precisión insuficiente (misma regla que el resto de la app), coordenada inválida, ninguna opción
 * con centro, o la más cercana queda más allá de `maxKm`.
 */
export function sugerirLugar(
  ubicacion: UbicacionLocal,
  opciones: readonly OpcionLugar[],
  maxKm: number = DISTANCIA_MAXIMA_PREFILL_KM,
): OpcionLugar | null {
  if (clasificarPrecision(ubicacion.radioM) === "insuficiente") return null;
  if (!coordenadaValida(ubicacion.lat, ubicacion.lng)) return null;

  let mejor: OpcionLugar | null = null;
  let mejorKm = Infinity;
  for (const opcion of opciones) {
    if (!opcion.centro || !coordenadaValida(opcion.centro.lat, opcion.centro.lng)) continue;
    const km = distanciaKm(ubicacion, opcion.centro);
    if (km < mejorKm) {
      mejor = opcion;
      mejorKm = km;
    }
  }
  return mejor !== null && mejorKm <= maxKm ? mejor : null;
}
