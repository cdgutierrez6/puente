import type { CoarsearGeo, DetectarCosecha } from "./contract";

/**
 * Tamaño de celda de la cuadrícula de anonimización, en grados (~1.1 km a esta latitud).
 * La geo pública SIEMPRE se redondea a esta celda: nunca se expone el punto exacto de una víctima.
 */
export const GRID_GRADOS = 0.01;

function snap(valor: number, grid: number): number {
  return Math.round(valor / grid) * grid;
}

/**
 * Redondea una coordenada exacta a la celda de cuadrícula. Pura.
 * Devuelve el identificador de celda (para agrupar) y su centro (para pintar en mapa).
 */
export const coarsearGeo: CoarsearGeo = (latExacta, lngExacta) => {
  const latCoarse = snap(latExacta, GRID_GRADOS);
  const lngCoarse = snap(lngExacta, GRID_GRADOS);
  // 2 decimales = precisión de la celda de 0.01°; evita filtrar dígitos de más.
  const geoCoarse = `${latCoarse.toFixed(2)},${lngCoarse.toFixed(2)}`;
  return { geoCoarse, latCoarse, lngCoarse };
};

/**
 * Detección de cosecha de contactos. Pura sobre timestamps de revelaciones recientes.
 * Cuenta cuántas caen dentro de la ventana y decide si congelar al actor.
 */
export const detectarCosecha: DetectarCosecha = (revelacionesRecientes, ahora, ventanaMin, umbral) => {
  const limite = ahora.getTime() - ventanaMin * 60_000;
  const conteoEnVentana = revelacionesRecientes.filter((d) => d.getTime() >= limite).length;
  return { congelar: conteoEnVentana >= umbral, conteoEnVentana };
};
