"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";
import { esRutaDeAyuda } from "./rutas-de-ayuda";

/**
 * Menú desplegable sobre `<details>`: abre y cierra sin JavaScript (con mala señal el menú sigue
 * sirviendo) y el navegador ya anuncia "expandido/contraído". El JS solo agrega lo que `<details>`
 * no hace: cerrar con Escape (devolviendo el foco al botón), al elegir un destino y al tocar fuera.
 */
export function MenuPlegable({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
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

  // El alto del panel depende de dónde quedó el botón: con los avisos arriba, un tope fijo lo sacaba
  // de la pantalla y había que mover dos barras de desplazamiento. Sin JavaScript rige el tope del CSS.
  const medirHueco = () => {
    const el = ref.current;
    if (el?.open) el.style.setProperty("--menu-arriba", `${Math.round(el.getBoundingClientRect().bottom)}px`);
  };

  return (
    <details
      ref={ref}
      onToggle={medirHueco}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !ref.current?.open) return;
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }}
      // En escritorio es el ancestro posicionado del panel: así cuelga del botón y no del borde de la ventana.
      className="group md:relative"
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg border-2 border-linea px-4 text-base font-semibold text-tinta-2 hover:bg-hueso [&::-webkit-details-marker]:hidden">
        {etiqueta}
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform group-open:rotate-180 motion-reduce:transition-none">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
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
