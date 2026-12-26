"use client";

import { ATRIBUTO_CAMBIA_PAIS, ENLACE_OTRO_PAIS, RUTA_CAMBIAR_PAIS } from "@/content/emergencia/cambiar-pais";
import { OPCIONES_PAIS } from "@/content/emergencia/paises";
import { useHrefConPais, usePaisDelShell } from "./useNumeroDelShell";

/**
 * País elegido y cómo cambiarlo, dentro del menú (también el del celular). Carga completa (marcado para
 * que `ConservarPais` no lo intercepte): así el menú se cierra aunque ya se esté en /sos.
 */
export function PaisEnMenu() {
  const codigo = usePaisDelShell();
  const conPais = useHrefConPais();
  const nombre = OPCIONES_PAIS.find((o) => o.codigo === codigo)?.nombre ?? "No encuentro mi lugar";
  return (
    <a href={conPais(RUTA_CAMBIAR_PAIS)} {...{ [ATRIBUTO_CAMBIA_PAIS]: true }} className="flex min-h-12 flex-wrap items-center gap-x-2 rounded-lg px-3 text-base text-tinta-2 hover:bg-hueso">
      <span>País: {nombre}.</span>
      <span className="font-semibold underline underline-offset-2">{ENLACE_OTRO_PAIS}</span>
    </a>
  );
}
