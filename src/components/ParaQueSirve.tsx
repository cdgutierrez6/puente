import { PARA_QUE_SIRVE, PENDIENTE_PARA_CASOS_REALES, ROTULO_PROYECTO } from "@/content/aviso-proyecto";

/** Portada sin datos reales: que es un proyecto en serio, para qué servirá y qué le falta. */
export function ParaQueSirve() {
  return (
    <div className="mt-4 max-w-prose border-l-4 border-amber-500 pl-4">
      <p className="font-bold">{ROTULO_PROYECTO}</p>
      <p className="mt-1">{PARA_QUE_SIRVE}</p>
      <p className="mt-1">{PENDIENTE_PARA_CASOS_REALES}</p>
    </div>
  );
}
