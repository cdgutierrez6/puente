"use client";

/**
 * Hook de ubicación para componentes cliente. Solo estado; la lógica vive en
 * obtener-ubicacion.ts. La ubicación se pide por acción explícita del usuario (`solicitar`),
 * nunca al montar: el permiso se pide en contexto (docs/investigacion-2026-12/02-sos.md §3).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { obtenerUbicacion, type GeolocationLike, type ResultadoUbicacion } from "./obtener-ubicacion";

export type EstadoUbicacion =
  | { readonly fase: "inactiva" }
  | { readonly fase: "buscando" }
  | { readonly fase: "lista"; readonly resultado: ResultadoUbicacion };

export function useUbicacion() {
  const [estado, setEstado] = useState<EstadoUbicacion>({ fase: "inactiva" });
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
    if (!ctrl.signal.aborted) setEstado({ fase: "lista", resultado });
  }, []);

  // Al desmontar se cancela la búsqueda y con ella se apaga el GPS.
  useEffect(() => () => control.current?.abort(), []);

  return { estado, solicitar };
}
