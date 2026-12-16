"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { BOTON } from "./estilos";

export interface EnlacePanel {
  href: string;
  etiqueta: string;
}

interface Props {
  enlaces: EnlacePanel[];
  /** Server action de cerrar sesión. */
  salir: () => Promise<void>;
}

/**
 * Navegación del panel. Por debajo de lg (1024 px) se colapsa tras un botón "Menú" con
 * `aria-expanded`; desde lg se muestra en línea. En md (768-1023 px) los 6 botones en fila miden
 * más que la ventana, por eso el corte es lg y no md. `flex-wrap` es la red de seguridad si un
 * rol con más enlaces o una fuente mayor la ensanchan.
 * El menú arranca CERRADO en móvil y la lista siempre existe en el DOM (con `hidden`), de modo
 * que `aria-controls` apunta a algo real.
 */
export function PanelNav({ enlaces, salir }: Props) {
  const [abierto, setAbierto] = useState(false);
  const idLista = useId();
  const ruta = usePathname();

  return (
    <nav
      aria-label="Panel de coordinación"
      className="lg:flex lg:items-center"
      onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
    >
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idLista}
        onClick={() => setAbierto((v) => !v)}
        className={`${BOTON.secundario} w-full lg:hidden`}
      >
        <span aria-hidden="true" className="mr-2">
          {abierto ? "✕" : "☰"}
        </span>
        Menú
      </button>

      <ul id={idLista} className={`${abierto ? "flex" : "hidden"} mt-2 flex-col gap-2 lg:mt-0 lg:flex lg:flex-row lg:flex-wrap lg:items-center`}>
        {enlaces.map((e) => (
          <li key={e.href}>
            {/* prefetch={false}: cada prefetch de /panel/* pasa por el proxy de Auth.js, que RENUEVA la
                cookie de sesión en su respuesta. Si «Salir» se pulsa con prefetches en vuelo, una
                respuesta tardía re-escribe el token DESPUÉS de que la acción lo borró y el cierre de
                sesión queda deshecho (e2e/panel/sesion.spec.ts lo detecta). */}
            <Link
              href={e.href}
              prefetch={false}
              aria-current={ruta === e.href ? "page" : undefined}
              className={`${BOTON.secundario} w-full lg:w-auto lg:px-3 aria-[current=page]:border-gray-900 aria-[current=page]:bg-gray-900 aria-[current=page]:text-white`}
            >
              {e.etiqueta}
            </Link>
          </li>
        ))}
        <li>
          <form action={salir}>
            <button type="submit" className={`${BOTON.secundario} w-full lg:w-auto lg:px-3`}>
              Salir
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
