"use client";

import { useCallback, useEffect, useState } from "react";
import { municipiosDeRespuesta, type Municipio } from "./municipios";

export type EstadoMunicipios = "cargando" | "listo" | "error";

/**
 * Carga la lista de municipios una vez (la respuesta es inmutable y cacheable por el navegador/CDN).
 * `reintentar` vuelve a pedirla sin recargar la página: así un fallo de señal no obliga a perder el formulario.
 */
export function useMunicipios() {
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [estado, setEstado] = useState<EstadoMunicipios>("cargando");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      try {
        const resp = await fetch("/api/municipios", { signal: ctrl.signal });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const lista = municipiosDeRespuesta(await resp.json());
        if (lista.length === 0) throw new Error("lista vacía");
        setMunicipios(lista);
        setEstado("listo");
      } catch (e) {
        if ((e as { name?: string }).name !== "AbortError") setEstado("error");
      }
    })();
    return () => ctrl.abort();
  }, [intento]);

  const reintentar = useCallback(() => {
    setEstado("cargando");
    setIntento((n) => n + 1);
  }, []);

  return { municipios, estado, reintentar };
}
