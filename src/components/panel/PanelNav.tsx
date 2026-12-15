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
 * Navegación del panel. En pantallas estrechas (< md) se colapsa tras un botón "Menú" con
 * `aria-expanded`; desde md se muestra en línea. Sin el colapso, 6 botones en 360 px desbordan.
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
      className="md:flex md:items-center"
      onKeyDown={(e) => e.key === "Escape" && setAbierto(false)}
    >
      <button
        type="button"
        aria-expanded={abierto}
        aria-controls={idLista}
        onClick={() => setAbierto((v) => !v)}
        className={`${BOTON.secundario} w-full md:hidden`}
      >
        <span aria-hidden="true" className="mr-2">
          {abierto ? "✕" : "☰"}
        </span>
        Menú
      </button>

      <ul id={idLista} className={`${abierto ? "flex" : "hidden"} mt-2 flex-col gap-2 md:mt-0 md:flex md:flex-row md:items-center`}>
        {enlaces.map((e) => (
          <li key={e.href}>
            <Link
              href={e.href}
              aria-current={ruta === e.href ? "page" : undefined}
              className={`${BOTON.secundario} w-full aria-[current=page]:border-gray-900 aria-[current=page]:bg-gray-900 aria-[current=page]:text-white`}
            >
              {e.etiqueta}
            </Link>
          </li>
        ))}
        <li>
          <form action={salir}>
            <button type="submit" className={`${BOTON.secundario} w-full`}>
              Salir
            </button>
          </form>
        </li>
      </ul>
    </nav>
  );
}
