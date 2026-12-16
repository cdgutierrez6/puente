import Link from "next/link";
import { NOMBRE_SITIO } from "@/lib/sitio";
import { Apariencia } from "./Apariencia";
import { EnlaceNavegacion } from "./EnlaceNavegacion";
import { MenuPlegable } from "./MenuPlegable";
import { ENLACES_RAPIDOS, GRUPOS_MENU } from "./navegacion";

/**
 * Cabecera v2: una fila de 56 px con el nombre (enlace a Inicio), tres atajos en escritorio y un
 * menú con los cuatro públicos y la Apariencia. En móvil solo queda el nombre y "Menú": la barra
 * inferior cubre las acciones de quien pide ayuda.
 *
 * Se conservan el `<header>` y el `aria-label="Puente: ir al inicio"`: los exige un test (v1 y v2).
 * No lleva ningún enlace de patrocinio: la cabecera aparece también en las pantallas de ayuda.
 */
export function CabeceraV2() {
  return (
    <header className="relative border-b border-linea-suave bg-papel pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="mx-auto flex min-h-14 max-w-5xl items-center justify-between gap-3">
        <Link
          href="/"
          aria-label={`${NOMBRE_SITIO}: ir al inicio`}
          className="inline-flex min-h-11 items-center font-display text-lg font-bold tracking-tight text-accion"
        >
          {NOMBRE_SITIO}
        </Link>

        <div className="flex items-center gap-1">
          <nav aria-label="Atajos" className="hidden items-center gap-1 md:flex">
            {ENLACES_RAPIDOS.map((e) => (
              <EnlaceNavegacion key={e.href} href={e.href} variante="barra">
                {e.etiqueta}
              </EnlaceNavegacion>
            ))}
          </nav>
          <MenuPlegable etiqueta="Menú">
            <div className="absolute inset-x-0 top-full z-40 max-h-[calc(100dvh-7rem)] overflow-y-auto border-b border-linea-suave bg-papel p-3 shadow-elev-3 md:inset-x-auto md:right-4 md:w-96 md:rounded-b-2xl md:border md:border-t-0">
              <nav aria-label="Menú de Puente" className="flex flex-col gap-3">
                {GRUPOS_MENU.map((g) => (
                  <section key={g.id} aria-labelledby={`menu-${g.id}`}>
                    <h2 id={`menu-${g.id}`} className="px-3 pb-1 text-sm font-semibold text-tinta-suave-2">
                      {g.titulo}
                    </h2>
                    <ul className="m-0 list-none p-0">
                      {g.enlaces.map((e) => (
                        <li key={e.href}>
                          <EnlaceNavegacion href={e.href} variante="menu">
                            {e.etiqueta}
                          </EnlaceNavegacion>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </nav>
              <div className="mt-3 border-t border-linea-suave pt-3">
                <Apariencia />
              </div>
            </div>
          </MenuPlegable>
        </div>
      </div>
    </header>
  );
}
