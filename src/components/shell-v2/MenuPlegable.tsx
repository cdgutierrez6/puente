"use client";

import { usePathname } from "next/navigation";
import { esPantallaBaja } from "@/lib/pantalla-baja";
import { useEffect, useRef, type ReactNode } from "react";
import { Chevron } from "@/components/ui/Chevron";
import { alCambiarElDiseno } from "./al-cambiar-el-diseno";
import { VARIABLE_ALTO_BARRA } from "./BarraInferior";
import { esRutaDeAyuda } from "./rutas-de-ayuda";

/** Lo que el panel baja respecto de su sitio natural (bajo la cabecera); lo usa su `top` en CabeceraV2. */
const VARIABLE_CORRIMIENTO = "--menu-corrimiento";

/** Borde inferior del aviso que se queda pegado arriba (el de demo desde 481 px); 0 si ninguno lo está. */
function bordeDelAvisoFijo(): number {
  const aviso = document.querySelector("[data-aviso-fijo]");
  return aviso && getComputedStyle(aviso).position === "sticky" ? aviso.getBoundingClientRect().bottom : 0;
}

// En pantalla baja, con todo lo de arriba a la vista quedaban unos 120 px para el menú. Se sube hasta el
// aviso del número de emergencia: sigue a la vista y tocable, y el panel gana lo que ocupaba el de demo.
// Devuelve cómo deshacerlo: al cerrar, la persona vuelve a donde estaba (si no se desplazó ni navegó).
function subirHastaElAvisoDeEmergencia(): () => void {
  const antes = window.scrollY;
  if (esPantallaBaja()) document.querySelector("[data-aviso-emergencia]")?.scrollIntoView({ block: "start" });
  const despues = window.scrollY;
  const pagina = location.pathname;
  return () => {
    if (antes !== despues && window.scrollY === despues && location.pathname === pagina) window.scrollTo(0, antes);
  };
}

// El alto del panel depende de dónde quedó el botón: con los avisos arriba, un tope fijo lo sacaba
// de la pantalla y había que mover dos barras de desplazamiento. Sin JavaScript rige el tope del CSS.
// Devuelve dónde empezaría el panel sin correrlo (negativo si la cabecera ya quedó arriba).
function medirHueco(el: HTMLDetailsElement): number {
  // Se mide donde EMPIEZA el panel (en celular, el borde de la cabecera: unos px bajo el botón); con el
  // borde del botón, el panel llegando hasta abajo se salía de la pantalla. +1 evita medio px de más.
  const panel = el.querySelector("[data-fondo-menu] + *") ?? el;
  el.style.removeProperty(VARIABLE_CORRIMIENTO); // primero se mide el sitio natural
  const natural = panel.getBoundingClientRect().top;
  // En celular el panel no se mete bajo el aviso fijo: su inicio (el enlace de país) quedaba tapado y ni
  // el desplazamiento del panel lo alcanzaba. Pasa al desplazar, o si una banda llega tarde. En
  // escritorio (sin fondo) el desplegable se va con la página, como siempre.
  const esCelular = (el.querySelector("[data-fondo-menu]")?.getClientRects().length ?? 0) > 0;
  const corrimiento = esCelular ? Math.max(0, bordeDelAvisoFijo() - natural) : 0;
  el.style.setProperty(VARIABLE_CORRIMIENTO, `${corrimiento}px`);
  el.style.setProperty("--menu-arriba", `${Math.ceil(natural + corrimiento)}px`);
  // Lo que ocupa la barra inferior (la fija ella; incluye la franja "borrar"). Sin barra, 0: el panel
  // llega hasta abajo. Sin JavaScript no se define nada y el CSS reserva el hueco por defecto.
  const barra = document.documentElement.style.getPropertyValue(VARIABLE_ALTO_BARRA);
  el.style.setProperty("--menu-abajo", barra || "0px");
  return natural;
}

/**
 * Menú desplegable sobre `<details>`: abre y cierra sin JavaScript (con mala señal el menú sigue
 * sirviendo) y el navegador ya anuncia "expandido/contraído". El JS solo agrega lo que `<details>`
 * no hace: cerrar con Escape (devolviendo el foco al botón), al elegir un destino, al tocar fuera y al
 * salir del menú con el teclado, y volver a medir el hueco al desplazar o girar la pantalla. En celular pone además un fondo opaco: sin él, la página se veía (y se
 * podía tocar) entre el final del panel y la barra inferior.
 */
export function MenuPlegable({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const volverDondeEstaba = useRef<(() => void) | null>(null);
  const pathname = usePathname();

  // Al navegar, el menú se cierra: si no, taparía la página nueva.
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const alTocarFuera = (e: PointerEvent) => {
      const el = ref.current;
      if (el?.open && e.target instanceof Node && !el.contains(e.target)) el.open = false;
    };
    document.addEventListener("pointerdown", alTocarFuera);
    return () => document.removeEventListener("pointerdown", alTocarFuera);
  }, []);

  const cerrar = () => {
    if (ref.current) ref.current.open = false;
  };

  // `onToggle` mide una sola vez: si después se desplaza, se gira la pantalla o llega tarde una banda
  // de arriba (ver `alCambiarElDiseno`), la cabecera se mueve y el fondo (fijo) no, y la página volvía a
  // asomar y el panel se salía por abajo. No se bloquea el scroll del documento: en
  // horizontal es la única forma de llegar al final del panel. Si el panel sale entero, se cierra.
  useEffect(() => {
    const seguirAlPanel = () => {
      const el = ref.current;
      if (!el?.open) return;
      const natural = medirHueco(el);
      // "Sale entero" se juzga desde su sitio natural: corrido bajo el aviso nunca saldría solo.
      const panel = el.querySelector("[data-fondo-menu] + *");
      if (panel && natural + panel.scrollHeight <= 0) el.open = false;
    };
    window.addEventListener("scroll", seguirAlPanel, { passive: true });
    window.addEventListener("resize", seguirAlPanel);
    const dejarDeObservar = alCambiarElDiseno(seguirAlPanel);
    return () => {
      dejarDeObservar();
      window.removeEventListener("scroll", seguirAlPanel);
      window.removeEventListener("resize", seguirAlPanel);
    };
  }, []);

  return (
    <details
      ref={ref}
      onToggle={() => {
        if (!ref.current?.open) {
          volverDondeEstaba.current?.();
          return;
        }
        volverDondeEstaba.current = subirHastaElAvisoDeEmergencia();
        medirHueco(ref.current);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !ref.current?.open) return;
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }}
      // Al tabular fuera, el menú se cierra: si no, el foco quedaría escondido detrás de él (WCAG 2.4.11).
      // Sin `relatedTarget` (Safari al tocar un enlace) no se cierra: el toque fuera ya lo cubre.
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) cerrar();
      }}
      // En escritorio es el ancestro posicionado del panel: así cuelga del botón y no del borde de la ventana.
      className="group md:relative"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border-2 border-linea px-4 text-base font-semibold text-tinta-2 hover:bg-hueso [&::-webkit-details-marker]:hidden">
        {etiqueta}
        <Chevron className="group-open:rotate-180" />
      </summary>
      {/* Solo celular. Debajo del panel (z-30 < z-40) y de la barra inferior, que sigue usable. No cubre
          lo de arriba: el aviso con el número de emergencia queda a la vista y se puede tocar. */}
      <div
        aria-hidden="true"
        data-fondo-menu
        onClick={cerrar}
        className="fixed inset-x-0 top-[var(--menu-arriba,100%)] bottom-0 z-30 bg-papel md:hidden"
      />
      {children}
    </details>
  );
}

/**
 * No pinta a sus hijos en las rutas de ayuda (ver `rutas-de-ayuda.ts`). Es componente de cliente
 * porque la cabecera es de servidor y no conoce la ruta; con `usePathname` el HTML del servidor ya
 * sale correcto, sin parpadeo.
 */
export function OcultarEnRutasDeAyuda({ children }: { children: ReactNode }) {
  return esRutaDeAyuda(usePathname()) ? null : <>{children}</>;
}

/** Texto que cambia en las rutas de ayuda (p. ej. el título del grupo "apoyo"). */
export function TextoSegunRuta({ normal, enRutaDeAyuda }: { normal: string; enRutaDeAyuda?: string }) {
  // El hook va siempre, antes de decidir: llamarlo tras un `&&` rompe el orden de hooks.
  const pathname = usePathname();
  return <>{enRutaDeAyuda !== undefined && esRutaDeAyuda(pathname) ? enRutaDeAyuda : normal}</>;
}
