import { NIVELES, type NivelZona } from "./zonas";

/**
 * Estilo visual de un marcador de zona. Lo comparten el mapa (nodos DOM) y la leyenda (React),
 * para que lo que explica la leyenda sea exactamente lo que se dibuja. La FORMA distingue el
 * nivel además del color (WCAG 1.4.1: el color no puede ser el único canal).
 */

const DIAMETRO_MIN = 32;
const DIAMETRO_MAX = 56;
const TOTAL_PARA_MAXIMO = 100;

/** Diámetro proporcional al volumen, acotado: legible con 5 solicitudes y sin tapar el mapa con 500. */
export function diametroPorTotal(total: number): number {
  const fraccion = Math.min(Math.max(total, 0), TOTAL_PARA_MAXIMO) / TOTAL_PARA_MAXIMO;
  return Math.round(DIAMETRO_MIN + fraccion * (DIAMETRO_MAX - DIAMETRO_MIN));
}

type Estilo = Record<string, string>;

/** El rombo es un cuadrado girado 45°; su contenido se contra-gira con `estiloContenido`. */
export function estiloMarcador(nivel: NivelZona, diametro: number): Estilo {
  const { forma, fondo, textoOscuro } = NIVELES[nivel];
  // Un cuadrado girado ocupa ~1,41 veces su lado en diagonal: se reduce para igualar el peso visual.
  const lado = forma === "rombo" ? Math.round(diametro * 0.78) : diametro;
  return {
    width: `${lado}px`,
    height: `${lado}px`,
    background: fondo,
    color: textoOscuro ? "#0a0a0a" : "#ffffff",
    border: "2px solid #ffffff",
    boxShadow: "0 1px 4px rgb(10 10 10 / 0.55)",
    borderRadius: forma === "circulo" ? "9999px" : forma === "cuadrado" ? "6px" : "4px",
    transform: forma === "rombo" ? "rotate(45deg)" : "none",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "0",
    font: "700 13px/1 var(--font-geist-sans), Arial, sans-serif",
    cursor: "pointer",
  };
}

export function estiloContenido(nivel: NivelZona): Estilo {
  return { transform: NIVELES[nivel].forma === "rombo" ? "rotate(-45deg)" : "none" };
}

/** Diámetro del marcador de grupo; <= RADIO_AGRUPACION_PX para que dos grupos nunca se solapen. */
export const DIAMETRO_GRUPO = 48;
const DIAMETRO_INSIGNIA = 20;

/**
 * Grupo de zonas cercanas: círculo oscuro con el número de zonas. Es deliberadamente distinto de
 * los tres niveles (fondo casi negro, aro doble) para que nadie lo lea como "zona activa".
 */
export function estiloGrupo(): Estilo {
  return {
    ...estiloMarcador("activa", DIAMETRO_GRUPO),
    background: "#0f172a",
    color: "#ffffff",
    position: "relative",
    // Aro doble: separa visualmente el grupo de un marcador de zona aun en escala de grises.
    boxShadow: "0 0 0 3px #0f172a, 0 2px 6px rgb(10 10 10 / 0.5)",
    font: "700 16px/1 var(--font-geist-sans), Arial, sans-serif",
  };
}

/** Insignia con la forma del nivel más urgente del grupo; va en la esquina del marcador de grupo. */
export function estiloInsignia(nivel: NivelZona): Estilo {
  return {
    ...estiloMarcador(nivel, DIAMETRO_INSIGNIA),
    position: "absolute",
    top: "-8px",
    right: "-8px",
    cursor: "inherit",
    pointerEvents: "none",
    boxShadow: "none",
  };
}
