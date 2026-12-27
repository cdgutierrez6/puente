"use client";

import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";

const QUE_ES_DE_COLOMBIA = {
  lista: "Las líneas de esta lista son de Colombia.",
  pagina: "Los números que menciona el texto de esta página, como el 123, son de Colombia.",
} as const;

/** El mapa solo tiene datos de Colombia: con otro país elegido se dice, para que no se lea como el suyo. */
export function NotaZonasDeColombia() {
  if (usePaisDelShell() === "CO") return null;
  return <p className="mt-1 text-sm font-semibold">Las zonas de este mapa son de Colombia.</p>;
}

/**
 * Sobre contenido escrito para Colombia (un directorio, preguntas frecuentes…), cuando la persona dijo
 * estar en otro país: el texto se conserva, pero dicho como lo que es, para que no se lea como el de
 * su país.
 */
export function AvisoLineasDeColombia({ que = "pagina" }: { que?: keyof typeof QUE_ES_DE_COLOMBIA }) {
  if (usePaisDelShell() === "CO") return null;
  return (
    <p data-aviso-colombia className="my-4 rounded-lg border-2 border-red-700 p-3 text-base font-semibold">
      {QUE_ES_DE_COLOMBIA[que]} El número de arriba es <NotaNumeroDeColombia />
    </p>
  );
}
