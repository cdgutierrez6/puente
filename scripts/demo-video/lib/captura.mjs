// @ts-check
/**
 * Tamaño del cuadro grabado. Playwright graba en píxeles CSS y NO sube el deviceScaleFactor al video: la
 * escala se fuerza en el navegador (CAPTURA.argsNavegador). Si una versión de Playwright/Chromium cambia
 * eso, el video sale a 1x en la esquina de un lienzo gris: esta comprobación lo convierte en error.
 */
import { CAPTURA, ESCRITORIO, ZOOM_ESCRITORIO } from "./config.mjs";

/**
 * @param {{ ancho: number, alto: number }} dimensiones viewport CSS
 * @param {number} [escala] factor con el que se lanzó el navegador
 * @returns {{ ancho: number, alto: number }}
 */
export const tamanoVideoEsperado = ({ ancho, alto }, escala = CAPTURA.escala) => ({ ancho: ancho * escala, alto: alto * escala });

/**
 * Pura. Lanza si el .webm medido no tiene el tamaño con el que se pidió grabar.
 * @param {{ ancho: number, alto: number }} medido @param {{ ancho: number, alto: number }} esperado @param {string} donde
 */
export function comprobarTamanoVideo(medido, esperado, donde) {
  if (medido.ancho !== esperado.ancho || medido.alto !== esperado.alto) {
    throw new Error(
      `${donde}: el video grabado mide ${medido.ancho}x${medido.alto} y se esperaba ${esperado.ancho}x${esperado.alto} ` +
        `(escala forzada). Revisa --force-device-scale-factor: sin la escala forzada el teléfono sale chico en un lienzo gris.`,
    );
  }
}

/**
 * Viewport CSS de una escena de escritorio con zoom. PURA. zoom 1 (o ausente) = ESCRITORIO tal cual; con zoom z el
 * viewport se reduce a 1/z con la MISMA proporción 16:9 y medidas pares, así el cuadro grabado llena igual el
 * rectángulo de disposicion("escritorio") y solo cambia el tamaño aparente de la app.
 * @param {number} [zoom]
 * @returns {{ ancho: number, alto: number }}
 */
export function viewportEscritorio(zoom = 1) {
  if (!Number.isFinite(zoom) || zoom < ZOOM_ESCRITORIO.min || zoom > ZOOM_ESCRITORIO.max) {
    throw new Error(`zoom de escritorio ${zoom} fuera de rango (${ZOOM_ESCRITORIO.min}-${ZOOM_ESCRITORIO.max})`);
  }
  if (zoom === 1) return { ancho: ESCRITORIO.ancho, alto: ESCRITORIO.alto };
  const alto = Math.round(ESCRITORIO.alto / zoom / 2) * 2;
  return { ancho: Math.round((alto * ESCRITORIO.ancho) / ESCRITORIO.alto / 2) * 2, alto };
}
