"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { EVENTO_ANUNCIO } from "./anuncios";

/**
 * Menú "Más acciones" de una tarjeta. Se apoya en <details>/<summary> (teclado y lector de
 * pantalla de serie) y añade lo que el elemento nativo no hace: cerrar con Escape devolviendo el
 * foco, cerrar al hacer clic fuera y al terminar una acción.
 */
export function MenuAcciones({ children, etiqueta = "Más acciones" }: { children: ReactNode; etiqueta?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const cerrar = () => {
      if (ref.current) ref.current.open = false;
    };
    const alPulsar = (e: PointerEvent) => {
      if (ref.current?.open && e.target instanceof Node && !ref.current.contains(e.target)) cerrar();
    };
    window.addEventListener("pointerdown", alPulsar);
    // Una acción terminada (bien o mal) ya no necesita el menú abierto sobre la tarjeta.
    window.addEventListener(EVENTO_ANUNCIO, cerrar);
    return () => {
      window.removeEventListener("pointerdown", alPulsar);
      window.removeEventListener(EVENTO_ANUNCIO, cerrar);
    };
  }, []);

  return (
    <details
      ref={ref}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && ref.current?.open) {
          ref.current.open = false;
          ref.current.querySelector("summary")?.focus();
        }
      }}
    >
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-gray-400 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
        {etiqueta}
        <span aria-hidden="true" className="ml-2 text-xs">
          ▾
        </span>
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-64 max-w-[calc(100vw-2rem)] space-y-1 rounded-xl border border-gray-300 bg-white p-2 shadow-elev-3">
        {children}
      </div>
    </details>
  );
}
