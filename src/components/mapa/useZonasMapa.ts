"use client";

import { useCallback, useEffect, useState } from "react";
import { cargarZonas } from "./clienteMapa";
import type { ZonaMapa } from "./zonas";

export type EstadoZonas =
  | { tipo: "cargando" }
  | { tipo: "error" }
  | { tipo: "listo"; zonas: ZonaMapa[] };

/**
 * Carga las zonas con cancelación al desmontar y reintento. El error NUNCA se traga: el estado
 * `error` muestra mensaje y botón (antes el catch dejaba el mapa vacío sin explicación).
 */
export function useZonasMapa(): { estado: EstadoZonas; reintentar: () => void } {
  const [estado, setEstado] = useState<EstadoZonas>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    cargarZonas(ctrl.signal)
      .then((zonas) => setEstado({ tipo: "listo", zonas }))
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setEstado({ tipo: "error" });
      });
    return () => ctrl.abort();
  }, [intento]);

  const reintentar = useCallback(() => {
    setEstado({ tipo: "cargando" });
    setIntento((n) => n + 1);
  }, []);

  return { estado, reintentar };
}
