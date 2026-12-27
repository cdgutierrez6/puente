"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { paisDeParametro } from "@/content/emergencia";
import { hrefConPaisDelShell, numeroSoloValeEnColombia, numerosDelShellPara, paisEfectivoDelShell, shellDiceElLugar } from "./numero-del-shell";
import { leerPaisActivo, leerPaisActivoEnServidor, suscribirPaisActivo } from "./pais-activo";

/**
 * Hook del shell: combina ruta, `?pais=` del router y el país que fijó el asistente (`pais-activo.ts`)
 * y delega en funciones puras. El store gana en /solicitar porque la URL puede ir por detrás del
 * asistente (ver `pais-activo.ts`); la URL sigue mandando en el servidor, en la hidratación y en el resto.
 * Vive aparte de `numero-del-shell.ts` porque un módulo "use client" no puede exportar constantes a
 * componentes de servidor (PortadaVitrina usa `NUMERO_EMERGENCIA_SHELL`).
 */
function usePaisEfectivo(): { pathname: string; pais: string | null } {
  const pathname = usePathname() ?? "";
  const paisUrl = useSearchParams()?.get("pais") ?? null;
  const paisActivo = useSyncExternalStore(suscribirPaisActivo, leerPaisActivo, leerPaisActivoEnServidor);
  return { pathname, pais: paisEfectivoDelShell(pathname, paisUrl, paisActivo) };
}

/** Código del país elegido ("CO" si nadie eligió; "XX" si no se reconoce). */
export function usePaisDelShell(): string {
  return paisDeParametro(usePaisEfectivo().pais);
}

export function useNumeroDelShell(): string {
  return useNumerosDelShell()[0];
}

/** Como `useNumeroDelShell`, con los de respaldo cuando no hay certeza del número local. */
export function useNumerosDelShell(): readonly string[] {
  return numerosDelShellPara(usePaisEfectivo().pais);
}

/**
 * ¿La barra debe decir de dónde es su número y cómo cambiarlo? Sí en toda ruta sin selector propio
 * (así un país elegido antes nunca queda escondido) y en /solicitar fuera de Colombia (ver `shellDiceElLugar`).
 */
export function useNumeroConNotaDeLugar(): boolean {
  const { pathname, pais } = usePaisEfectivo();
  return shellDiceElLugar(pathname, pais);
}

/** ¿Hay que aclarar que el número del shell es el de Colombia? (ver `numeroSoloValeEnColombia`). */
export function useNumeroSoloValeEnColombia(): boolean {
  const { pathname, pais } = usePaisEfectivo();
  return numeroSoloValeEnColombia(pathname, pais);
}

/** Devuelve la función que añade a un enlace interno el país que manda en el shell (ver `hrefConPaisDelShell`). */
export function useHrefConPais(): (href: string) => string {
  const { pais } = usePaisEfectivo();
  return (href) => hrefConPaisDelShell(href, pais);
}
