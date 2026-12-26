import type { ReactNode } from "react";
import { Chevron } from "@/components/ui";
import { RESUMEN_DETALLE } from "./estilos";

/** Clase que el `<details>` debe llevar para que el indicador de su resumen gire al abrir. */
export const DETALLE = "group/detalle";

/**
 * Resumen de un plegable con indicador propio: con `display:flex` el navegador quita el triángulo y,
 * sin él, lo plegado parece un rótulo y nadie lo abre.
 */
export function ResumenDetalle({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <summary className={`${RESUMEN_DETALLE} ${className}`}>
      {children}
      <Chevron className="group-open/detalle:rotate-180" />
    </summary>
  );
}
