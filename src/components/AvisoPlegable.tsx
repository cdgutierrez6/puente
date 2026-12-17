"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Corte de pantalla "celular" del chrome superior (px). Por encima, los avisos se ven completos tal
 * como siempre. Va escrito como literal `max-[480px]` en las clases de los CUATRO archivos del chrome
 * superior (este, DemoBanner, SimulacroBanner y BarraEmergencia) porque Tailwind solo genera las
 * clases que lee como texto. `chrome-movil-corte.test.ts` hace fallar la CI si alguno usa otro número.
 *
 * El complemento ("de 481 px en adelante") se escribe `not-max-[480px]`, no con un `min` de 481 px: así
 * hay UN solo número y no existe hueco para anchos fraccionarios (480,5 px no caía ni en el `max` de 480
 * ni en el `min` de 481, y mostraba el botón Y el panel).
 */
export const ANCHO_MAXIMO_CELULAR_PX = 480;

/**
 * Aviso que en celular se pliega a UNA línea con un "Ver detalles", y en pantallas más anchas se
 * muestra entero y sin botón.
 *
 * Por qué existe: en un teléfono los tres avisos del chrome superior (demostración, 123 y simulacro)
 * apilados dejaban casi una cuarta parte de la pantalla ocupada antes del contenido. Nada se
 * borra: el texto completo sigue en el documento y se abre con el botón (teclado incluido). Un botón
 * y no `<details>`: el panel tiene que quedar SIEMPRE visible en escritorio, y el contenido de un
 * `<details>` cerrado no se puede forzar a mostrarse con CSS en todos los navegadores.
 *
 * Plegado = `display:none` (solo en celular): el texto escondido tampoco lo lee un lector de
 * pantalla hasta que se abre, igual que un `<details>` cerrado. El estado inicial es plegado, así
 * que el servidor y el cliente pintan lo mismo (sin saltos de diseño).
 */
export function AvisoPlegable({ resumen, children }: { resumen: ReactNode; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const idPanel = useId();

  return (
    <>
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idPanel}
        onClick={() => setAbierto((v) => !v)}
        // 44 px de alto: tamaño táctil cómodo. La fila completa es el botón, no solo el texto.
        className="flex min-h-11 w-full items-center justify-between gap-3 text-left not-max-[480px]:hidden"
      >
        <span className="min-w-0">{resumen}</span>
        {/* Visible Y parte del nombre accesible (WCAG 2.5.3): quien dicta "ver detalles" lo activa. */}
        <span className="shrink-0 font-semibold underline underline-offset-2">
          {abierto ? "Ocultar" : "Ver detalles"}
        </span>
      </button>
      <div id={idPanel} className={abierto ? undefined : "max-[480px]:hidden"}>
        {children}
      </div>
    </>
  );
}
