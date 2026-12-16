/**
 * Plus Code (Open Location Code) calculado en el cliente, sin red y sin dependencias.
 *
 * PORQUÉ existe: quien llama a una línea de emergencia puede dictar un código corto y sin
 * ambigüedades en vez de coordenadas. El código se calcula en el teléfono; nada sale de él.
 *
 * Implementado desde la especificación pública de Open Location Code (Apache-2.0,
 * https://github.com/google/open-location-code); no se copió código de la librería. Solo se
 * soporta la longitud de 10 dígitos (celda de ~14 x 14 m), que es la que se dicta por teléfono.
 * Los vectores de prueba (Zúrich, 0/0) vienen de la especificación.
 */

/** 20 símbolos sin vocales ni caracteres confundibles: así no se forman palabras ni se leen mal. */
export const ALFABETO_PLUS_CODE = "23456789CFGHJMPQRVWX";

const BASE = ALFABETO_PLUS_CODE.length; // 20
const PARES = 5; // 5 pares lat/lng = 10 dígitos
/** Celdas por grado en la resolución de 10 dígitos (1/8000 de grado ≈ 14 m en el ecuador). */
const CELDAS_POR_GRADO = 8000;
const SEPARADOR = "+";
const POSICION_SEPARADOR = 8;

function aCelda(valorGrados: number): number {
  // toFixed evita que 1098924.7199999999 (error de coma flotante) caiga en la celda de abajo.
  return Math.floor(Number((valorGrados * CELDAS_POR_GRADO).toFixed(6)));
}

/**
 * Plus Code completo de 10 dígitos, p. ej. "8FVC9G8F+6X".
 * Latitud fuera de [-90, 90] se recorta; la longitud se normaliza a [-180, 180).
 * Lanza `RangeError` si algún valor no es un número finito: un código inventado sería peor que ninguno.
 */
export function codificarPlusCode(latitud: number, longitud: number): string {
  if (!Number.isFinite(latitud) || !Number.isFinite(longitud)) {
    throw new RangeError("Plus Code: latitud y longitud deben ser números finitos");
  }
  const lat = Math.min(90, Math.max(-90, latitud)) + 90;
  const lng = (((longitud + 180) % 360) + 360) % 360;

  const maxLat = 180 * CELDAS_POR_GRADO;
  // En el polo norte (lat = 90) la celda se pega a la última válida, como indica la especificación.
  const celdaLat = Math.min(aCelda(lat), maxLat - 1);
  const celdaLng = aCelda(lng);

  const digitosLat: number[] = [];
  const digitosLng: number[] = [];
  let restoLat = celdaLat;
  let restoLng = celdaLng;
  for (let i = 0; i < PARES; i++) {
    digitosLat.unshift(restoLat % BASE);
    digitosLng.unshift(restoLng % BASE);
    restoLat = Math.floor(restoLat / BASE);
    restoLng = Math.floor(restoLng / BASE);
  }

  let codigo = "";
  for (let i = 0; i < PARES; i++) {
    codigo += ALFABETO_PLUS_CODE[digitosLat[i]] + ALFABETO_PLUS_CODE[digitosLng[i]];
  }
  return codigo.slice(0, POSICION_SEPARADOR) + SEPARADOR + codigo.slice(POSICION_SEPARADOR);
}
