"use client";

/**
 * Como `useUbicacion` de `@/lib/geoloc`, pero guarda también CUÁNDO terminó la lectura: A2 y A4
 * muestran la hora y la antigüedad, porque una ubicación vieja puede mandar a quien busca al
 * lugar equivocado. La lógica de precisión sigue siendo la de `obtenerUbicacion` (una sola fuente).
 * La ubicación vive solo en memoria del navegador; no hay ninguna petición de red.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { obtenerUbicacion, type GeolocationLike, type ResultadoUbicacion } from "@/lib/geoloc";

export type EstadoLectura =
  | { fase: "inactiva" }
  | { fase: "buscando" }
  | { fase: "lista"; resultado: ResultadoUbicacion; leidoEn: number };

export function useLecturaUbicacion() {
  const [estado, setEstado] = useState<EstadoLectura>({ fase: "inactiva" });
  const control = useRef<AbortController | null>(null);

  const solicitar = useCallback(async () => {
    control.current?.abort();
    const ctrl = new AbortController();
    control.current = ctrl;
    setEstado({ fase: "buscando" });
    const resultado = await obtenerUbicacion(
      typeof navigator === "undefined" ? undefined : (navigator.geolocation as GeolocationLike | undefined),
      typeof window !== "undefined" && window.isSecureContext,
      { senal: ctrl.signal },
    );
    if (!ctrl.signal.aborted) setEstado({ fase: "lista", resultado, leidoEn: Date.now() });
  }, []);

  // Al salir de la pantalla se cancela la búsqueda y se apaga el GPS.
  useEffect(() => () => control.current?.abort(), []);

  return { estado, solicitar };
}

/**
 * Lo que "Enviar mi ubicación" y "letra grande" comparten cuando se abren en la misma página: la
 * lectura y el "dónde estás". Vive en memoria de la pantalla; no se guarda ni se envía.
 */
export function useUbicacionConReferencia() {
  const lectura = useLecturaUbicacion();
  const [referencia, setReferencia] = useState("");
  return { ...lectura, referencia, setReferencia };
}

export type UbicacionConReferencia = ReturnType<typeof useUbicacionConReferencia>;
