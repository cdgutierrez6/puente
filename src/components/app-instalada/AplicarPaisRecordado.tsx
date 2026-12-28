"use client";

import { useEffect } from "react";
import { estaInstalada } from "./instalacion";
import { leerPaisRecordado } from "./pais-recordado";

/**
 * ¿Es la primera pantalla de Puente en esta ventana? La Navigation API cuenta solo las del mismo sitio;
 * donde no existe, sirve el historial (una app recién abierta tiene una sola entrada).
 */
function esPrimeraPantalla(): boolean {
  const { navigation } = window as Window & { navigation?: { currentEntry?: { index: number } | null } };
  return (navigation?.currentEntry?.index ?? window.history.length - 1) === 0;
}

/**
 * Abrir en frío desde el icono instalado no trae `?pais=`: sin esto, quien guardó México vería el
 * número de Colombia. Si hay un país guardado distinto, se vuelve a abrir la MISMA pantalla con él,
 * conservando el resto de la dirección.
 *
 * `soloAlAbrirApp` limita el cambio a abrir la app (el atajo `?origen=app`, o la primera pantalla de la
 * app instalada): los enlaces normales no cambian, y elegir "Colombia" dentro de la app no rebota.
 */
export function AplicarPaisRecordado({ soloAlAbrirApp = false }: { soloAlAbrirApp?: boolean }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("pais")) return;
    const abriendo = url.searchParams.get("origen") === "app" || (estaInstalada() && esPrimeraPantalla());
    if (soloAlAbrirApp && !abriendo) return;
    const pais = leerPaisRecordado();
    if (!pais || pais === "CO") return;
    url.searchParams.set("pais", pais);
    window.location.replace(url.href);
  }, [soloAlAbrirApp]);
  return null;
}
