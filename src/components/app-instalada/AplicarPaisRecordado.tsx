"use client";

import { useEffect } from "react";
import { leerPaisRecordado } from "./pais-recordado";

/**
 * Abrir en frío desde el icono instalado no trae `?pais=`: sin esto, quien guardó México vería el
 * número de Colombia. Si hay un país guardado distinto, se vuelve a abrir la MISMA pantalla con él.
 * `soloDesdeApp` limita el cambio al atajo (`?origen=app`): los enlaces normales no cambian.
 */
export function AplicarPaisRecordado({ soloDesdeApp = false }: { soloDesdeApp?: boolean }) {
  useEffect(() => {
    const consulta = new URLSearchParams(window.location.search);
    if (consulta.has("pais") || (soloDesdeApp && consulta.get("origen") !== "app")) return;
    const pais = leerPaisRecordado();
    if (pais && pais !== "CO") window.location.replace(`${window.location.pathname}?pais=${pais}`);
  }, [soloDesdeApp]);
  return null;
}
