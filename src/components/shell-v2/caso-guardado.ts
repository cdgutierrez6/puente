"use client";

import { useSyncExternalStore } from "react";
import { CLAVE_SEGUIMIENTO, olvidarCasoEnEsteTelefono } from "@/lib/almacen-seguimiento";

/**
 * Lo que el shell sabe del caso guardado en este dispositivo, en UN solo lugar: la barra inferior
 * (móvil) y el control de la cabecera (escritorio) leen y borran por aquí. Antes de esto cada
 * superficie habría tenido su propia copia y, si una se desviaba, una borraría algo que la otra
 * sigue mostrando.
 */

function suscribirse(alCambiar: () => void): () => void {
  window.addEventListener("storage", alCambiar);
  return () => window.removeEventListener("storage", alCambiar);
}

/** Token de "Mi caso" en localStorage, o null si no hay (o si el almacenamiento está bloqueado). */
export function leerTokenGuardado(): string | null {
  try {
    return window.localStorage.getItem(CLAVE_SEGUIMIENTO);
  } catch {
    return null; // navegación privada o almacenamiento bloqueado: simplemente no hay "Mi caso"
  }
}

/** En el servidor y en la hidratación vale null: sin desajuste entre el HTML y el cliente. */
export function useTokenGuardado(): string | null {
  return useSyncExternalStore(suscribirse, leerTokenGuardado, () => null);
}

/** Un token en blanco no es un caso. */
export const hayTokenUsable = (token: string | null): boolean => token !== null && token.trim() !== "";

/**
 * Quita el caso recordado en este dispositivo (la función de dominio es `olvidarCasoEnEsteTelefono`).
 * NO toca nada en Puente. Avisa a ESTA pestaña: `storage` solo se dispara en las otras.
 */
export function borrarCasoGuardado(): void {
  try {
    olvidarCasoEnEsteTelefono(window.localStorage);
  } catch {
    /* almacenamiento bloqueado: no había nada guardado que borrar */
  }
  window.dispatchEvent(new Event("storage"));
}
