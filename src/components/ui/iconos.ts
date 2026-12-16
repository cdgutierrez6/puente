/**
 * Geometria de los iconos de Puente. Dibujados para este proyecto (no copiados de ninguna
 * libreria): rejilla 24x24, trazo 2, extremos redondos. Cada valor son las primitivas SVG
 * en linea; `Icono` las pinta con `currentColor` para que sigan los temas (oscuro, contraste).
 * Se prohiben emojis como icono (informe 10, H4): renderizan distinto por sistema y no se tematizan.
 */
export type Primitiva =
  | { t: "path"; d: string }
  | { t: "circle"; cx: number; cy: number; r: number };

const p = (d: string): Primitiva => ({ t: "path", d });
const c = (cx: number, cy: number, r: number): Primitiva => ({ t: "circle", cx, cy, r });

export const ICONOS = {
  telefono: [p("M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z")],
  sos: [c(12, 12, 10), p("M12 7v6"), p("M12 17h.01")],
  agua: [p("M12 3s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11z")],
  comida: [p("M4 11h16a8 8 0 0 1-16 0z"), p("M8 7c0-1.2 1-1.8 1-3"), p("M12 7c0-1.2 1-1.8 1-3"), p("M16 7c0-1.2 1-1.8 1-3")],
  salud: [p("M9 3h6v6h6v6h-6v6H9v-6H3V9h6z")],
  refugio: [p("M3 11 12 3l9 8"), p("M5 9.5V21h14V9.5"), p("M10 21v-6h4v6")],
  rescate: [c(12, 12, 9), c(12, 12, 4), p("m5.6 5.6 3.5 3.5"), p("m14.9 14.9 3.5 3.5"), p("m18.4 5.6-3.5 3.5"), p("m9.1 14.9-3.5 3.5")],
  higiene: [p("M9 3h6v3H9z"), p("M7 9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z"), p("M7 13h10")],
  mensaje: [p("M4 5h16v12H9l-5 4z")],
  mapa: [p("M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"), p("M9 4v14"), p("M15 6v14")],
  pin: [p("M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"), c(12, 9.5, 2.5)],
  ubicacion: [c(12, 12, 6), c(12, 12, 1.5), p("M12 2v3"), p("M12 19v3"), p("M2 12h3"), p("M19 12h3")],
  personas: [c(9, 8, 3), p("M3 20a6 6 0 0 1 12 0"), c(17, 9, 2.5), p("M17 14a5 5 0 0 1 4 6")],
  nino: [c(12, 5, 2.5), p("M8 21v-6a4 4 0 0 1 8 0v6"), p("M9 12 6 10"), p("m15 12 3-2")],
  mayor: [c(10, 5, 2), p("M10 9v6l-1 6"), p("M10 15l3 6"), p("M13 10h3v11")],
  embarazada: [c(10, 5, 2), p("M9 9h3c3 0 4 3 3 5.5-.5 1-1.5 1.5-3 1.5v5"), p("M9 9v6"), p("M9 15l-1 6")],
  herido: [p("M4.5 14.5 14.5 4.5a3.5 3.5 0 0 1 5 5l-10 10a3.5 3.5 0 0 1-5-5z"), p("m9.5 9.5 5 5")],
  candado: [p("M5 11h14v10H5z"), p("M8 11V7a4 4 0 0 1 8 0v4")],
  escudo: [p("M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z")],
  corazon: [p("M12 20s-8-4.7-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.3 12 20 12 20z")],
  // Glifo generico de rama de codigo: NO es el logotipo oficial de GitHub (marca registrada).
  github: [c(6, 5, 2), c(6, 19, 2), c(18, 8, 2), p("M6 7v10"), p("M18 10a6 6 0 0 1-6 6H8")],
  codigo: [p("m8 7-5 5 5 5"), p("m16 7 5 5-5 5")],
  check: [p("m4 12.5 5 5L20 6.5")],
  advertencia: [p("M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"), p("M12 9v4"), p("M12 17h.01")],
} as const satisfies Record<string, readonly Primitiva[]>;

export type NombreIcono = keyof typeof ICONOS;
export const NOMBRES_ICONO = Object.keys(ICONOS) as NombreIcono[];
