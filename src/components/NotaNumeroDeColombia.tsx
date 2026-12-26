import { ENLACE_OTRO_PAIS, ETIQUETA_EN_COLOMBIA, RUTA_CAMBIAR_PAIS } from "@/content/emergencia/cambiar-pais";

/**
 * Acompaña a un número de emergencia de Colombia donde no se sabe el país de la persona: dice de
 * dónde es y cómo cambiarlo, para que nunca se lea como el número de otro país.
 * `<a>` y no `<Link>`: la carga completa hace que el navegador salte a la sección de países.
 */
export function NotaNumeroDeColombia({ className = "" }: { className?: string }) {
  return (
    <span className={className}>
      {ETIQUETA_EN_COLOMBIA}.{" "}
      <a href={RUTA_CAMBIAR_PAIS} className="inline-block min-h-6 font-semibold underline underline-offset-2">
        {ENLACE_OTRO_PAIS}
      </a>
    </span>
  );
}
