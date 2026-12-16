import { paisDesdeParametro } from "@/components/sos/compartir";
import { numeroPrincipalParaMostrar, resolverNumerosEmergencia } from "@/content/emergencia";
import { esRutaActiva } from "./navegacion";

/** Número del shell cuando no se sabe de otro lugar: Colombia, único país donde opera Puente. */
export const NUMERO_EMERGENCIA_SHELL = numeroPrincipalParaMostrar(resolverNumerosEmergencia("CO"));

/**
 * Qué número ofrece el shell en una ruta. Solo /sos (y sus hijas) honran `?pais=`: allí la persona
 * dice que no está en Colombia, y el shell no puede seguir ofreciendo el 123 por encima del número
 * que la página sí resuelve. Fuera de /sos el país no se lee: el parámetro no significa nada ahí.
 * Pura, para probarla sin router.
 */
export function numeroDelShellPara(pathname: string, paisParam: string | null): string {
  if (!esRutaActiva(pathname, "/sos")) return NUMERO_EMERGENCIA_SHELL;
  const pais = paisDesdeParametro(paisParam ?? undefined);
  return numeroPrincipalParaMostrar(resolverNumerosEmergencia(pais));
}
