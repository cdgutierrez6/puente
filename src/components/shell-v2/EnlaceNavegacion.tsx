"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { esRutaActiva } from "./navegacion";
import { useHrefConPais } from "./useNumeroDelShell";

/** "barra": enlace suelto de la cabecera. "menu": fila del menú desplegable. */
type Variante = "barra" | "menu";

const CLASES: Record<Variante, string> = {
  barra: "inline-flex min-h-11 items-center rounded-lg px-3 text-base font-semibold text-tinta-2 hover:bg-hueso",
  menu: "flex min-h-12 lg:min-h-11 items-center rounded-lg px-3 text-base text-tinta-2 hover:bg-hueso",
};

/**
 * Enlace que se marca como página actual (`aria-current="page"`) para quien no ve el color.
 * Es de cliente solo por `usePathname`; todo lo demás del shell se renderiza en el servidor.
 */
export function EnlaceNavegacion({ href, variante, children }: { href: string; variante: Variante; children: ReactNode }) {
  const activo = esRutaActiva(usePathname() ?? "", href);
  const conPais = useHrefConPais();
  return (
    <Link
      href={conPais(href)}
      aria-current={activo ? "page" : undefined}
      className={`${CLASES[variante]} ${activo ? "font-bold underline decoration-2 underline-offset-4" : ""}`}
    >
      {children}
    </Link>
  );
}
