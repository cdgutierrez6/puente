"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { numeroDelShellPara, paisEfectivoDelShell } from "./numero-del-shell";
import { leerPaisActivo, leerPaisActivoEnServidor, suscribirPaisActivo } from "./pais-activo";

/**
 * Hook del shell: combina ruta, `?pais=` del router y el país que fijó el asistente (`pais-activo.ts`)
 * y delega en funciones puras. El store gana en /solicitar porque la URL puede ir por detrás del
 * asistente (ver `pais-activo.ts`); la URL sigue mandando en el servidor, en la hidratación y en /sos.
 * Vive aparte de `numero-del-shell.ts` porque un módulo "use client" no puede exportar constantes a
 * componentes de servidor (PortadaVitrina usa `NUMERO_EMERGENCIA_SHELL`).
 */
export function useNumeroDelShell(): string {
  const pathname = usePathname() ?? "";
  const paisUrl = useSearchParams()?.get("pais") ?? null;
  const paisActivo = useSyncExternalStore(suscribirPaisActivo, leerPaisActivo, leerPaisActivoEnServidor);
  return numeroDelShellPara(pathname, paisEfectivoDelShell(pathname, paisUrl, paisActivo));
}
