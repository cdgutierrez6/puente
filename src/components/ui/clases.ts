/** Une fragmentos de clase ignorando los vacios. Una sola utilidad para todo `ui/`. */
export function unir(...partes: Array<string | false | null | undefined>): string {
  return partes.filter(Boolean).join(" ");
}

/**
 * Alto minimo tactil (px) por tamano. UNA fuente de verdad: de aqui salen tanto la clase de
 * Tailwind (`min-h-[48px]`) como el test que exige >= 44 px (WCAG 2.5.5 / norma del repo).
 * Se sube a 48 en rutas de ayuda porque hay manos mojadas, guantes o temblor (informe 10, 6.5).
 */
export const TACTIL_MINIMO_PX = 44;
export const ALTO_POR_TAMANO = { normal: 48, grande: 56 } as const;
export type TamanoControl = keyof typeof ALTO_POR_TAMANO;

export function claseAlto(tamano: TamanoControl): string {
  return `min-h-[${ALTO_POR_TAMANO[tamano]}px]`;
}

/**
 * Anillo de foco compartido. Usa el token v2 si existe y cae al azul de v1: estos componentes
 * conviven con ambas interfaces (bandera PUENTE_UI) y no deben depender de T1.1.
 */
export const CLASE_FOCO =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accion,#1d4ed8)]";
