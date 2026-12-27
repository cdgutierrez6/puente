"use client";

import { useHrefConPais, usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";
import { ATRIBUTO_CAMBIA_PAIS, ENLACE_OTRO_PAIS, ETIQUETA_EN_COLOMBIA, RUTA_CAMBIAR_PAIS } from "@/content/emergencia/cambiar-pais";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";

/**
 * Acompaña a un número de emergencia donde la pantalla no tiene selector de país: dice de dónde es y
 * cómo cambiarlo, para que nunca se lea como el número de otro país.
 * `<a>` y no `<Link>`, y marcado para que `ConservarPais` no lo intercepte: la carga completa hace que
 * el navegador salte a la sección de países y cierra el menú. El país actual lo añade el propio enlace.
 */
export function NotaNumeroDeColombia({
  className = "",
  sinEnlace = false,
}: {
  className?: string;
  /** Solo dice de dónde es el número, porque la misma pantalla ya ofrece el enlace para cambiar de país. */
  sinEnlace?: boolean;
}) {
  const pais = usePaisDelShell();
  const conPais = useHrefConPais();
  return (
    <span className={className}>
      {pais === "CO" ? ETIQUETA_EN_COLOMBIA : etiquetaDeLugar(pais)}.
      {!sinEnlace && (
        <>
          {" "}
          <a href={conPais(RUTA_CAMBIAR_PAIS)} {...{ [ATRIBUTO_CAMBIA_PAIS]: true }} className="inline-block min-h-6 font-semibold underline underline-offset-2">
            {ENLACE_OTRO_PAIS}
          </a>
        </>
      )}
    </span>
  );
}
