/**
 * Bloques de carga. `animate-pulse` se neutraliza con prefers-reduced-motion en globals.css.
 * El contenedor (EstadoCargando) anuncia "Cargando" una sola vez a lectores de pantalla en vez
 * de leer cada bloque.
 */
import type { ReactNode } from "react";

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-gray-200 ${className}`} />;
}

export function EstadoCargando({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite">
      <span className="sr-only">{etiqueta}</span>
      {children}
    </div>
  );
}
