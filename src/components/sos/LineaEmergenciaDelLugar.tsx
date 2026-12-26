"use client";

import { usePaisDelShell } from "@/components/shell-v2/useNumeroDelShell";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { LineaEmergencia } from "./LineaEmergencia";

/**
 * `LineaEmergencia` para pantallas sin país propio: sigue el país que eligió la persona, igual que la
 * barra. Fijar "CO" aquí mandaba a llamar al 123 a quien ya había dicho estar en otro país.
 */
export function LineaEmergenciaDelLugar() {
  return <LineaEmergencia numeros={resolverNumerosEmergencia(usePaisDelShell())} />;
}
