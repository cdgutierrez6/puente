"use client";

import { useNumeroDelShell, useNumeroConNotaDeLugar } from "@/components/shell-v2/useNumeroDelShell";
import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";

/**
 * Banda de seguridad de vida (123-first). Puente NO es una línea de emergencia; su latencia
 * no es de segundos. Se muestra en todas las superficies públicas (do-no-harm).
 *
 * El enlace es un botón-píldora de 44 px de alto: en una emergencia se pulsa con el pulgar y
 * con la mano temblando, no con la precisión de un enlace de texto.
 *
 * El número NO está fijo: en /sos?pais=XX lo resuelve la misma función que la barra v2 y la página
 * (useNumeroDelShell). Fuera de /sos, y en Colombia, sigue siendo el 123. Lo fija un test que
 * enumera los `tel:123` literales permitidos en src/app y src/components.
 *
 * Es compacta a propósito (una fila en móvil): con el aviso de demo y el de simulacro, tres
 * bandas fijas empujaban el botón "Pedir ayuda" fuera de la primera pantalla de un celular.
 */
export function SafetyBanner() {
  const numero = useNumeroDelShell();
  const conNota = useNumeroConNotaDeLugar();
  return (
    <div
      role="region"
      aria-label="Aviso de seguridad"
      className="bg-red-700 py-1.5 bajo:py-0.5 pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] text-white"
    >
      {/* En móvil, texto a la izquierda y botón a la derecha en UNA fila (el aviso del 123 no
          pierde ni una palabra, solo deja de apilarse en tres filas). Desde sm todo en una línea. */}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 sm:justify-center sm:gap-4">
        <p className="min-w-0 text-xs leading-snug sm:text-center sm:text-sm bajo:text-xs bajo:leading-tight">
          <span className="text-sm font-semibold">¿Hay riesgo para la vida ahora?</span>{" "}
          <span className="text-red-50">Puente no reemplaza a la línea de emergencias.</span>
        </p>
        <a
          href={`tel:${numero}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-llamada px-4 text-sm font-bold text-sobre-llamada hover:bg-llamada-hover"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
          </svg>
          {`Llama al ${numero}`}
        </a>
      </div>
      {/* Línea aparte y DESPUÉS del botón: la llamada sigue siendo lo primero que se toca. */}
      {conNota && (
        <p className="mx-auto max-w-5xl text-center text-xs">
          {numero} <NotaNumeroDeColombia />
        </p>
      )}
    </div>
  );
}
