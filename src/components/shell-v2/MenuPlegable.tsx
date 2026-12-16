"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, type ReactNode } from "react";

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

  return (
    <details
      ref={ref}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !ref.current?.open) return;
        ref.current.open = false;
        ref.current.querySelector("summary")?.focus();
      }}
      className="group"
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
