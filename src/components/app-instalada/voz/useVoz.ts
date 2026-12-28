"use client";

import { useSyncExternalStore } from "react";
import { leerEstadoVoz, leerEstadoVozEnServidor, leerVozActiva, suscribirVoz } from "./controlador";

function suscribirPreferencia(avisar: () => void): () => void {
  window.addEventListener("storage", avisar);
  return () => window.removeEventListener("storage", avisar);
}

export const useVozActiva = () => useSyncExternalStore(suscribirPreferencia, leerVozActiva, () => false);
export const useEstadoVoz = () => useSyncExternalStore(suscribirVoz, leerEstadoVoz, leerEstadoVozEnServidor);
