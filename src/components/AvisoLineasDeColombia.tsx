"use client";

import { NotaNumeroDeColombia } from "@/components/NotaNumeroDeColombia";
import { usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";

/**
 * Sobre un directorio que solo tiene líneas de Colombia, cuando la persona dijo estar en otro país:
 * la lista se conserva, pero dicha como lo que es, para que no se lea como la de su país.
 */
export function AvisoLineasDeColombia() {
  if (usePaisDelShell() === "CO") return null;
  return (
    <p className="mt-4 rounded-lg border-2 border-red-700 p-3 font-semibold">
      Las líneas de esta lista son de Colombia. El número de arriba <NotaNumeroDeColombia />
    </p>
  );
}
