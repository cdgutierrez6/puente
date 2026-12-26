"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { hrefConPaisDelShell, numeroSoloValeEnColombia, numerosDelShellPara, paisEfectivoDelShell } from "./numero-del-shell";
import { leerPaisActivo, leerPaisActivoEnServidor, suscribirPaisActivo } from "./pais-activo";

/**
 * Hook del shell: combina ruta, `?pais=` del router y el país que fijó el asistente (`pais-activo.ts`)
 * y delega en funciones puras. El store gana en /solicitar porque la URL puede ir por detrás del
 * asistente (ver `pais-activo.ts`); la URL sigue mandando en el servidor, en la hidratación y en /sos.
 * Vive aparte de `numero-del-shell.ts` porque un módulo "use client" no puede exportar constantes a
 * componentes de servidor (PortadaVitrina usa `NUMERO_EMERGENCIA_SHELL`).
 */
export function useNumeroDelShell(): string {
  return useNumerosDelShell()[0];
}

/** Como `useNumeroDelShell`, con los de respaldo cuando no hay certeza del número local. */
export function useNumerosDelShell(): readonly string[] {
  const pathname = usePathname() ?? "";
  const paisUrl = useSearchParams()?.get("pais") ?? null;
  const paisActivo = useSyncExternalStore(suscribirPaisActivo, leerPaisActivo, leerPaisActivoEnServidor);
  return numerosDelShellPara(pathname, paisEfectivoDelShell(pathname, paisUrl, paisActivo));
}

/** ¿Hay que aclarar que el número del shell es el de Colombia? (ver `numeroSoloValeEnColombia`). */
export function useNumeroSoloValeEnColombia(): boolean {
  return numeroSoloValeEnColombia(usePathname() ?? "");
}

/** Devuelve la función que añade a un enlace interno el país que manda en el shell (ver `hrefConPaisDelShell`). */
export function useHrefConPais(): (href: string) => string {
  const pathname = usePathname() ?? "";
  const paisUrl = useSearchParams()?.get("pais") ?? null;
  const paisActivo = useSyncExternalStore(suscribirPaisActivo, leerPaisActivo, leerPaisActivoEnServidor);
  return (href) => hrefConPaisDelShell(href, pathname, paisEfectivoDelShell(pathname, paisUrl, paisActivo));
}
