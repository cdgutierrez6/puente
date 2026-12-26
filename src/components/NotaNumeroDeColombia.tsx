"use client";

import { usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";
import { ENLACE_OTRO_PAIS, ETIQUETA_EN_COLOMBIA, RUTA_CAMBIAR_PAIS } from "@/content/emergencia/cambiar-pais";
import { etiquetaDeLugar } from "@/content/emergencia/nombre-pais";

/**
 * Acompaña a un número de emergencia donde la pantalla no tiene selector de país: dice de dónde es y
 * cómo cambiarlo, para que nunca se lea como el número de otro país.
 * `<a>` y no `<Link>`: la carga completa hace que el navegador salte a la sección de países.
 */
export function NotaNumeroDeColombia({ className = "" }: { className?: string }) {
  const pais = usePaisDelShell();
  return (
    <span className={className}>
      {pais === "CO" ? ETIQUETA_EN_COLOMBIA : etiquetaDeLugar(pais)}.{" "}
      <a href={RUTA_CAMBIAR_PAIS} className="inline-block min-h-6 font-semibold underline underline-offset-2">
        {ENLACE_OTRO_PAIS}
      </a>
    </span>
  );
}
