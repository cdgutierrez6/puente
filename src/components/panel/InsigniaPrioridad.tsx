import type { NivelPrioridad } from "@prisma/client";
import { ETIQUETA_PRIORIDAD } from "./etiquetas";

/**
 * Prioridad con TRES señales redundantes: texto, forma y color (WCAG 1.4.1: el color no puede ser
 * la única vía). Las formas son distintas entre sí (triángulo, rombo, cuadrado, círculo) para que
 * se distingan también en escala de grises o con daltonismo. Contraste de cada par >= 4,5:1.
 */
const ESTILO: Record<NivelPrioridad, { clase: string; forma: React.ReactNode }> = {
  CRITICO: {
    clase: "bg-red-700 text-white",
    forma: <polygon points="6,1 11,11 1,11" />,
  },
  ALTO: {
    clase: "bg-orange-700 text-white",
    forma: <polygon points="6,0.5 11.5,6 6,11.5 0.5,6" />,
  },
  MEDIO: {
    clase: "bg-yellow-300 text-black",
    forma: <rect x="1.5" y="1.5" width="9" height="9" />,
  },
  INFORMATIVO: {
    clase: "bg-gray-200 text-gray-900",
    forma: <circle cx="6" cy="6" r="5" />,
  },
};

export function InsigniaPrioridad({ nivel }: { nivel: NivelPrioridad }) {
  const { clase, forma } = ESTILO[nivel];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold ${clase}`}>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="h-3 w-3 fill-current">
        {forma}
      </svg>
      {ETIQUETA_PRIORIDAD[nivel]}
    </span>
  );
}
