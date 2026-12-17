import type { Locator, Page } from "@playwright/test";

/**
 * Abre «Más acciones» de una fila SOLO si está cerrado. El menú es un <details> y su resumen
 * alterna: pulsarlo con el menú ya abierto (p. ej. tras «Ver contacto», que no lo cierra) lo
 * cerraría y el botón siguiente quedaría oculto, con un clic que espera para siempre.
 */
export async function abrirMenuAcciones(fila: Locator): Promise<void> {
  const menu = fila.locator("details").first();
  const abierto = await menu.evaluate((d) => (d as HTMLDetailsElement).open);
  if (!abierto) await menu.locator("summary").click();
}

/**
 * Filas de NECESIDAD del panel (las `li` hoja). Una tarjeta de caso también es un `li` y contiene
 * a sus filas: filtrar `li` por texto devolvería la tarjeta entera (y tomaría el primer botón de
 * cualquiera de sus necesidades), así que se acota a las que no contienen otro `li`.
 */
export function filasDeNecesidad(page: Page): Locator {
  return page.locator("li:not(:has(li))");
}

/** La necesidad del caso de ejemplo del recorrido: ya tomada por el coordinador y en progreso. */
export function filaDelCasoDelRecorrido(page: Page): Locator {
  // La insignia de estado, no cualquier texto: una necesidad ASIGNADA tiene el botón «Marcar en
  // progreso», y un filtro por subcadena la confundiría con la del recorrido (y el seguimiento
  // público de ejemplo pertenece a OTRO caso).
  const insigniaEnProgreso = page.getByText(/^en progreso$/i);
  return filasDeNecesidad(page).filter({ has: insigniaEnProgreso }).filter({ hasText: "Tuyo" }).first();
}
