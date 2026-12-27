"use client";

import Link from "../shell-v2/EnlaceConPais";
import { useSyncExternalStore } from "react";
import { CLAVE_PASO_RECORRIDO, enlaceDePaso, indiceDePaso } from "./estado";

/**
 * Enlace "Volver al recorrido" para montar en las páginas a las que el recorrido lleva (mapa,
 * solicitar, panel, seguimiento). Solo aparece si la persona empezó el recorrido en esta pestaña
 * (sessionStorage), así que no estorba al resto de visitantes.
 */

function suscribir(avisar: () => void): () => void {
  window.addEventListener("storage", avisar);
  return () => window.removeEventListener("storage", avisar);
}

function leerPaso(): string {
  try {
    return window.sessionStorage.getItem(CLAVE_PASO_RECORRIDO) ?? "";
  } catch {
    return "";
  }
}

export function VolverAlRecorrido() {
  const guardado = useSyncExternalStore(suscribir, leerPaso, () => "");
  // Se valida contra un máximo holgado: este componente no conoce cuántos pasos hay.
  const indice = indiceDePaso(guardado, 99);
  if (indice === null) return null;

  return (
    <Link
      href={enlaceDePaso(indice + 1)}
      className="fixed right-4 bottom-4 z-40 inline-flex min-h-12 items-center rounded-full bg-gray-900 px-5 text-sm font-semibold text-white shadow-elev-3 hover:bg-black"
    >
      Volver al recorrido
    </Link>
  );
}
