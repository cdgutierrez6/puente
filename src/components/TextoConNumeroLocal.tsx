"use client";

import { EnlaceEmergenciaDelLugar } from "@/components/EnlaceEmergenciaDelLugar";
import { usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";

const MENCION = "al 123";

/**
 * Frase escrita para Colombia que nombra el 123. En Colombia sale tal cual; fuera, el número local va
 * primero y el 123 queda rotulado como el de Colombia.
 */
export function TextoConNumeroLocal({ texto }: { texto: string }) {
  const pais = usePaisDelShell();
  const [antes, ...resto] = texto.split(MENCION);
  if (pais === "CO" || resto.length === 0) return texto;
  return (
    <>
      {antes}al <EnlaceEmergenciaDelLugar className="underline" /> (en Colombia, el 123){resto.join(MENCION)}
    </>
  );
}
