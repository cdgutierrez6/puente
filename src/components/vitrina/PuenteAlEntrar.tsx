"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Traza el puente cuando entra en pantalla: está muy abajo y, animado al cargar, terminaba antes de
 * que alguien lo viera. El HTML sale completo; solo se "desarma" (`data-puente="esperando"`) si al
 * montar aún no se ve, así no parpadea y sin JavaScript queda entero. El movimiento vive en
 * vitrina.css, que lo anula con `prefers-reduced-motion`.
 */
export function PuenteAlEntrar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada) return;
        if (entrada.intersectionRatio >= 0.6) {
          if (el.dataset.puente === "esperando") el.dataset.puente = "armando";
          observador.disconnect();
        } else if (!entrada.isIntersecting) {
          el.dataset.puente = "esperando";
        }
      },
      { threshold: [0, 0.6] },
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return <div ref={ref}>{children}</div>;
}
