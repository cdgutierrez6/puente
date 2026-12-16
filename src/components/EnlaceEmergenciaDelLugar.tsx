"use client";

import { useNumeroDelShell } from "@/components/shell-v2/useNumeroDelShell";

/**
 * El número de emergencia en medio de una frase (p. ej. el aviso de demo). Lo decide la misma
 * regla que la barra del shell: fuera de Colombia (`/sos?pais=XX`) no se ofrece el 123 como si
 * fuera local. Es cliente porque el layout raíz no puede leer los parámetros de la URL.
 */
export function EnlaceEmergenciaDelLugar({ className }: { className?: string }) {
  const numero = useNumeroDelShell();
  return (
    <a href={`tel:${numero}`} className={className}>
      {numero}
    </a>
  );
}
