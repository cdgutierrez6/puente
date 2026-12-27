/**
 * WCAG 2.4.11: un control enfocado no debe quedar bajo la barra fija inferior. El navegador respeta
 * `scroll-padding` al desplazar, pero NO desplaza lo que ya se ve a medias (un textarea o un botón
 * asomando bajo la barra se quedan así). Aquí se sube lo que falte.
 */

import { alCambiarElDiseno } from "./al-cambiar-el-diseno";

/** Aire entre el control y la barra, para que se vea también su anillo de foco. */
const HOLGURA_PX = 8;

/** Píxeles que hay que bajar la página. Nunca tanto que el inicio del control quede sobre `techo`. */
export function desplazamientoParaDespejar(control: { top: number; bottom: number }, techo: number, piso: number): number {
  const falta = control.bottom + HOLGURA_PX - piso;
  return falta <= 0 ? 0 : Math.max(0, Math.min(falta, control.top - techo));
}

/** Gestos con los que la persona mueve la página a propósito: después de ellos no se le devuelve. */
const GESTOS_DE_DESPLAZAMIENTO = ["wheel", "touchmove", "pointerdown"] as const;

/**
 * Escucha el foco y despeja el control. `obstaculo` devuelve el elemento fijo más alto del borde
 * inferior (oculto en escritorio: mide 0 y no se hace nada). Devuelve la función que deja de escuchar.
 *
 * Solo con `:focus-visible` (teclado y campos de texto): al tocar un botón no aplica, y mover la
 * página entre el `mousedown` y el `mouseup` se tragaría el clic.
 *
 * También vuelve a despejar si el diseño cambia con el control ya enfocado (una banda que llega tarde
 * lo empuja bajo la barra), salvo que la persona haya desplazado o usado otra tecla desde entonces.
 */
export function despejarAlEnfocar(obstaculo: () => HTMLElement | null): () => void {
  let pendiente = 0;
  let enfocado: HTMLElement | null = null;
  function despejar() {
    cancelAnimationFrame(pendiente);
    // Un cuadro después: primero el navegador hace su propio desplazamiento.
    pendiente = requestAnimationFrame(() => {
      const control = enfocado;
      const caja = obstaculo()?.getBoundingClientRect();
      if (!control || control !== document.activeElement) return;
      if (!caja || caja.height === 0 || !control.matches(":focus-visible")) return;
      const techo = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const top = desplazamientoParaDespejar(control.getBoundingClientRect(), techo, caja.top);
      if (top > 0) window.scrollBy({ top, behavior: "instant" });
    });
  }
  function alEnfocar(evento: FocusEvent) {
    const control = evento.target;
    if (!(control instanceof HTMLElement) || !control.closest("main, footer")) return;
    enfocado = control;
    despejar();
  }
  const soltar = () => {
    enfocado = null;
  };
  const alTeclear = (e: KeyboardEvent) => {
    if (e.key !== "Tab" && e.key !== "Shift") soltar();
  };
  document.addEventListener("focusin", alEnfocar);
  document.addEventListener("keydown", alTeclear);
  for (const gesto of GESTOS_DE_DESPLAZAMIENTO) window.addEventListener(gesto, soltar, { passive: true });
  const dejarDeObservar = alCambiarElDiseno(despejar);
  return () => {
    dejarDeObservar();
    cancelAnimationFrame(pendiente);
    document.removeEventListener("focusin", alEnfocar);
    document.removeEventListener("keydown", alTeclear);
    for (const gesto of GESTOS_DE_DESPLAZAMIENTO) window.removeEventListener(gesto, soltar);
  };
}
