"use client";

import { Fragment } from "react";
import { useNumeroSoloValeEnColombia, useNumerosDelShell } from "@/components/shell-v2/useNumeroDelShell";
import { ETIQUETA_EN_COLOMBIA } from "@/content/emergencia/cambiar-pais";

/**
 * El número de emergencia en medio de una frase (p. ej. el aviso de demo). Lo decide la misma
 * regla que la barra del shell: fuera de Colombia (`/sos?pais=XX`) no se ofrece el 123 como si
 * fuera local. Es cliente porque el layout raíz no puede leer los parámetros de la URL.
 */
export function EnlaceEmergenciaDelLugar({
  className,
  sinLugar = false,
}: {
  className?: string;
  /** Para quien ya dice el lugar al lado (con `NotaNumeroDeColombia`): no repite "en Colombia". */
  sinLugar?: boolean;
}) {
  const numeros = useNumerosDelShell();
  const soloColombia = useNumeroSoloValeEnColombia();
  const enlaces = numeros.map((numero, i) => (
    <Fragment key={numero}>
      {i > 0 && " o al "}
      <a href={`tel:${numero}`} aria-label={`Llamar al ${numero}, línea de emergencias`} className={className}>
        {numero}
      </a>
    </Fragment>
  ));
  // La forma de cambiar de país la da la barra de emergencia, que está en la misma pantalla.
  return soloColombia && !sinLugar ? <>{enlaces} {ETIQUETA_EN_COLOMBIA}</> : enlaces;
}
