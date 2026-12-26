"use client";

import { useCallback, useEffect, useState } from "react";
import { urlArchivoPais } from "../lugar/datos";
import { municipiosDeGeo, municipiosDeRespuesta, type Municipio } from "./municipios";

export type EstadoMunicipios = "cargando" | "listo" | "error";

/** "api": la base (v1). "geo": la lista completa publicada, la misma del asistente (v2). */
export type FuenteMunicipios = "api" | "geo";

const FUENTES: Record<FuenteMunicipios, { url: string; leer: (cuerpo: unknown) => Municipio[] }> = {
  api: { url: "/api/municipios", leer: municipiosDeRespuesta },
  geo: { url: urlArchivoPais("CO"), leer: municipiosDeGeo },
};

/**
 * Carga la lista de municipios una vez (la respuesta es inmutable y cacheable por el navegador/CDN).
 * `reintentar` vuelve a pedirla sin recargar la página: así un fallo de señal no obliga a perder el formulario.
 */
export function useMunicipios(fuente: FuenteMunicipios = "api") {
  const [municipios, setMunicipios] = useState<Municipio[]>([]);
  const [estado, setEstado] = useState<EstadoMunicipios>("cargando");
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    (async () => {
      try {
        const { url, leer } = FUENTES[fuente];
        const resp = await fetch(url, { signal: ctrl.signal });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const lista = leer(await resp.json());
        if (lista.length === 0) throw new Error("lista vacía");
        setMunicipios(lista);
        setEstado("listo");
      } catch (e) {
        if ((e as { name?: string }).name !== "AbortError") setEstado("error");
      }
    })();
    return () => ctrl.abort();
  }, [intento, fuente]);

  const reintentar = useCallback(() => {
    setEstado("cargando");
    setIntento((n) => n + 1);
  }, []);

  return { municipios, estado, reintentar };
}
