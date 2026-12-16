"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { unir } from "./clases";

/** "Paso 2 de 6". Acota para que un indice fuera de rango nunca muestre "Paso 9 de 6". */
export function textoPaso(actual: number, total: number): string {
  const totalSeguro = Math.max(1, Math.floor(total));
  const actualSeguro = Math.min(totalSeguro, Math.max(1, Math.floor(actual)));
  return `Paso ${actualSeguro} de ${totalSeguro}`;
}

interface BarraPasosProps {
  actual: number;
  total: number;
  className?: string;
}

/**
 * Progreso de un flujo. El texto ("Paso 2 de 6") lleva el significado; las marcas son
 * apoyo visual y por eso van ocultas a lectores. `aria-live` anuncia el cambio de paso.
 */
export function BarraPasos({ actual, total, className }: BarraPasosProps) {
  const texto = textoPaso(actual, total);
  const totalSeguro = Math.max(1, Math.floor(total));
  const actualSeguro = Math.min(totalSeguro, Math.max(1, Math.floor(actual)));
  return (
    <div className={unir("w-full", className)}>
      <p aria-live="polite" className="mb-2 text-sm font-semibold">
        {texto}
      </p>
      <div aria-hidden="true" className="flex gap-1">
        {Array.from({ length: totalSeguro }, (_, i) => (
          <span
            key={i}
            data-hecho={i < actualSeguro}
            className={unir(
              "h-2 flex-1 rounded-full",
              i < actualSeguro ? "bg-[var(--color-accion,#0b5563)]" : "bg-[var(--color-linea-suave,#d9d2c4)]",
            )}
          />
        ))}
      </div>
    </div>
  );
}

interface PasoProps {
  titulo: string;
  children: ReactNode;
  /** Pasalo en true cuando el paso se acaba de mostrar: el foco va al titulo (lector de pantalla). */
  enfocar?: boolean;
  className?: string;
}

/** Contenedor de un paso. Al cambiar de paso el foco pasa al `h2`, que se anuncia solo. */
export function Paso({ titulo, children, enfocar = false, className }: PasoProps) {
  const refTitulo = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (enfocar) refTitulo.current?.focus();
  }, [enfocar, titulo]);
  return (
    <section className={unir("flex flex-col gap-4", className)}>
      <h2 ref={refTitulo} tabIndex={-1} className="text-2xl font-bold outline-none">
        {titulo}
      </h2>
      {children}
    </section>
  );
}
