import Link from "@/components/shell-v2/EnlaceConPais";
import { NOMBRE_SITIO } from "@/lib/sitio";
import { Apariencia } from "./Apariencia";
import { BorrarCasoEscritorio } from "./BorrarCasoEscritorio";
import { EnlaceNavegacion } from "./EnlaceNavegacion";
import { MenuPlegable, OcultarEnRutasDeAyuda, TextoSegunRuta } from "./MenuPlegable";
import { PaisEnMenu } from "./PaisEnMenu";
import { ENLACES_RAPIDOS, GRUPOS_MENU } from "./navegacion";
import { TITULO_DE_GRUPO_EN_RUTAS_DE_AYUDA, esEnlaceAEsconderEnAyuda } from "./rutas-de-ayuda";

/**
 * Cabecera v2: una fila de 56 px con el nombre (enlace a Inicio), tres atajos en escritorio y un
 * menú con los cuatro públicos y la Apariencia. En móvil solo queda el nombre y "Menú": la barra
 * inferior cubre las acciones de quien pide ayuda.
 * En escritorio, y solo si hay un caso guardado, añade "Borrar mi caso" (en móvil ese borrado vive en la
 * barra inferior): en un computador compartido era la única forma de quitar el caso recordado.
 *
 * Se conservan el `<header>` y el `aria-label="Puente: ir al inicio"`: los exige un test (v1 y v2).
 * Los enlaces de patrocinio se esconden en las rutas de ayuda (`rutas-de-ayuda.ts`): la cabecera
 * aparece también en /sos, /solicitar y seguimiento, donde nadie debe toparse con una petición de apoyo.
 */
export function CabeceraV2() {
  return (
    <header className="relative border-b border-linea-suave bg-papel pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))]">
      <div className="mx-auto flex min-h-14 max-w-5xl max-[480px]:min-h-12 bajo:min-h-12 items-center justify-between gap-3">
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
          <BorrarCasoEscritorio />
          <MenuPlegable etiqueta="Menú">
            {/*
               * Alto: en móvil se descuenta lo que ocupe la barra inferior (`--menu-abajo`, medido; 5rem sin JS); desde `md` no existe (BarraInferior es
               * `md:hidden`). El piso de 12rem nunca supera lo que queda bajo la cabecera: en pantalla baja sacaba
               * el panel fuera. En `lg` van cuatro columnas para que ninguna opción quede oculta tras un scroll.
               */}
            <div className="absolute inset-x-0 top-[calc(100%+var(--menu-corrimiento,0px))] md:top-full z-40 max-h-[max(min(12rem,calc(100dvh-var(--menu-arriba,7rem))),calc(100dvh-var(--menu-arriba,7rem)-var(--menu-abajo,5rem)))] md:max-h-[max(min(12rem,calc(100dvh-var(--menu-arriba,7rem))),calc(100dvh-var(--menu-arriba,7rem)-0.5rem))] overflow-y-auto overscroll-contain border-b border-linea-suave bg-papel p-3 shadow-elev-3 md:inset-x-auto md:right-0 md:mt-2 md:w-[36rem] md:max-w-[calc(100vw-2rem)] md:rounded-2xl md:border lg:w-[60rem]">
              <div className="mb-2 border-b border-linea-suave pb-2">
                <PaisEnMenu />
              </div>
              <nav aria-label="Menú de Puente" className="flex flex-col gap-3 md:grid md:grid-cols-2 md:items-start md:gap-x-4 lg:grid-cols-4 lg:gap-x-2">
                {GRUPOS_MENU.map((g) => (
                  <section key={g.id} aria-labelledby={`menu-${g.id}`}>
                    <h2 id={`menu-${g.id}`} className="px-3 pb-1 text-sm font-semibold text-tinta-suave-2">
                      <TextoSegunRuta normal={g.titulo} enRutaDeAyuda={TITULO_DE_GRUPO_EN_RUTAS_DE_AYUDA[g.id]} />
                    </h2>
                    <ul className="m-0 list-none p-0">
                      {g.enlaces.map((e) => (
                        <ItemDeMenu key={e.href} href={e.href} etiqueta={e.etiqueta} />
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

function ItemDeMenu({ href, etiqueta }: { href: string; etiqueta: string }) {
  const item = (
    <li>
      <EnlaceNavegacion href={href} variante="menu">
        {etiqueta}
      </EnlaceNavegacion>
    </li>
  );
  return esEnlaceAEsconderEnAyuda(href) ? <OcultarEnRutasDeAyuda>{item}</OcultarEnRutasDeAyuda> : item;
}
