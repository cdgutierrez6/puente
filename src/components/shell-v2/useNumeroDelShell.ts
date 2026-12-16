"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { numeroDelShellPara } from "./numero-del-shell";

/**
 * Hook del shell: lee ruta y `?pais=` del router y delega en la función pura. Vive aparte de
 * `numero-del-shell.ts` porque un módulo "use client" no puede exportar constantes a componentes
 * de servidor (PortadaVitrina usa `NUMERO_EMERGENCIA_SHELL`).
 */
export function useNumeroDelShell(): string {
  const pathname = usePathname() ?? "";
  const pais = useSearchParams()?.get("pais") ?? null;
  return numeroDelShellPara(pathname, pais);
}
