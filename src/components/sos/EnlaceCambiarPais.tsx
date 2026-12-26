"use client";

import { ANCLA_FUERA_DE_COLOMBIA, ENLACE_CAMBIAR_PAIS } from "./textos";

/**
 * Salta a la sección de otros países y ABRE su `<details>`: Chromium lo abre solo al navegar al ancla,
 * pero no todos los navegadores lo hacen.
 */
export function EnlaceCambiarPais() {
  return (
    <a
      href={`#${ANCLA_FUERA_DE_COLOMBIA}`}
      className="inline-flex min-h-11 items-center font-semibold underline underline-offset-2"
      onClick={() => document.getElementById(ANCLA_FUERA_DE_COLOMBIA)?.closest("details")?.setAttribute("open", "")}
    >
      {ENLACE_CAMBIAR_PAIS}
    </a>
  );
}
