/**
 * Hacia qué lado abrir el detalle de una zona para no tapar los marcadores vecinos (un marcador
 * tapado no se puede pulsar sin cerrar antes el detalle). Puro: se prueba sin MapLibre.
 */

export interface Punto {
  x: number;
  y: number;
}

/** Ancla de MapLibre: el lado del detalle que queda pegado al marcador. */
export type AnclaPopup = "bottom" | "top" | "left" | "right" | "bottom-left" | "bottom-right" | "top-left" | "top-right";

export interface Tamano {
  ancho: number;
  alto: number;
}

/** Medio marcador: un vecino cuenta como tapado aunque el detalle solo le pise el borde. */
const RADIO_MARCADOR_PX = 14;

/** Lo que MapLibre separa en cada eje un ancla de esquina cuando `offset` es un número. */
const enDiagonal = (separacion: number) => Math.round(Math.sqrt(0.5 * separacion ** 2));

/** Esquina de la caja del detalle con cada ancla. El orden decide los empates: arriba es lo habitual. */
const CAJAS: readonly [AnclaPopup, (p: Punto, t: Tamano, separacion: number) => [number, number]][] = [
  ["bottom", (p, t, s) => [p.x - t.ancho / 2, p.y - t.alto - s]],
  ["top", (p, t, s) => [p.x - t.ancho / 2, p.y + s]],
  ["left", (p, t, s) => [p.x + s, p.y - t.alto / 2]],
  ["right", (p, t, s) => [p.x - t.ancho - s, p.y - t.alto / 2]],
  // En diagonal: cerca de una esquina ninguna de las cuatro de arriba cabe en un mapa angosto.
  ["bottom-left", (p, t, s) => [p.x + enDiagonal(s), p.y - t.alto - enDiagonal(s)]],
  ["bottom-right", (p, t, s) => [p.x - t.ancho - enDiagonal(s), p.y - t.alto - enDiagonal(s)]],
  ["top-left", (p, t, s) => [p.x + enDiagonal(s), p.y + enDiagonal(s)]],
  ["top-right", (p, t, s) => [p.x - t.ancho - enDiagonal(s), p.y + enDiagonal(s)]],
];

/**
 * Ancho máximo del detalle para que SIEMPRE quepa a lo ancho hacia algún lado. Centrado (bottom/top) cabe lejos de los
 * bordes y pegado a un lado (left/right) cabe cerca de ellos; para que no quede una franja sin ninguna
 * opción, el ancho no puede pasar de 2/3 del lienzo menos la separación. Solo recorta en celular.
 */
export function anchoMaximoDetalle(anchoLienzo: number, separacion: number, tope: number): number {
  return Math.min(tope, Math.floor((2 * (anchoLienzo - separacion)) / 3));
}

export function elegirAnclaPopup(
  marcador: Punto,
  vecinos: readonly Punto[],
  lienzo: Tamano,
  detalle: Tamano,
  separacion: number,
): AnclaPopup {
  const puntaje = (izq: number, arriba: number) => {
    const tapados = vecinos.filter(
      (v) =>
        v.x >= izq - RADIO_MARCADOR_PX &&
        v.x <= izq + detalle.ancho + RADIO_MARCADOR_PX &&
        v.y >= arriba - RADIO_MARCADOR_PX &&
        v.y <= arriba + detalle.alto + RADIO_MARCADOR_PX,
    ).length;
    const seSale = izq < 0 || arriba < 0 || izq + detalle.ancho > lienzo.ancho || arriba + detalle.alto > lienzo.alto;
    // Salirse del mapa (texto cortado) es peor que tapar cualquier cantidad de vecinos.
    return tapados + (seSale ? vecinos.length + 1 : 0);
  };
  const [mejor] = CAJAS.map(([ancla, esquina]) => ({ ancla, valor: puntaje(...esquina(marcador, detalle, separacion)) })).sort((a, b) => a.valor - b.valor);
  return mejor.ancla;
}
