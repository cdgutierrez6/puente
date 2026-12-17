/**
 * Punto único para el registro de consejos en BORRADOR de la v1 (T10.14).
 *
 * Por qué existe: `resolver.ts` (T10.4, de otra tarea) tiene `CONSEJOS_REGISTRADOS = []`. Este archivo
 * arma lo que se le puede añadir (`...CONSEJOS_BORRADOR_V1`) sin que T10.14 toque ese archivo.
 * Quien lo conecte debe hacer UNA línea; mientras no se conecte, ningún consejo llega a pantalla.
 *
 * Tsunami y volcán esperan al tipo en `TIPOS_INCIDENTE` (M3a). Se separan por DATO, no por una
 * lista escrita a mano: cuando M3a añada `TSUNAMI` y `ERUPCION_VOLCANICA`, pasan solos al registro.
 */
import { TIPOS_INCIDENTE } from "@/core/domain/enums";
import type { Consejo } from "../../tipos";
import { CONSEJOS_DESLIZAMIENTO_CO } from "../CO/deslizamiento";
import { CONSEJOS_INCENDIO_FORESTAL_CO } from "../CO/incendio-forestal";
import { CONSEJOS_INUNDACION_CO } from "../CO/inundacion-y-avenida";
import { CONSEJOS_SISMO_CO } from "../CO/sismo";
import { CONSEJOS_TSUNAMI_CO } from "../CO/tsunami";
import { CONSEJOS_VOLCAN_CO } from "../CO/volcan";
import type { ConsejoDeAmenazaFutura } from "./constructor";
import {
  CONSEJOS_GLOBALES_DESLIZAMIENTO,
  CONSEJOS_GLOBALES_INCENDIO,
  CONSEJOS_GLOBALES_INUNDACION,
  CONSEJOS_GLOBALES_SISMO,
  CONSEJOS_GLOBALES_TSUNAMI,
  CONSEJOS_GLOBALES_VOLCAN,
} from "./fallback-ifrc";

export { FUENTES_GUIAS_V1 } from "./fuentes-guias";

export const TODOS_LOS_CONSEJOS_BORRADOR_V1: ReadonlyArray<ConsejoDeAmenazaFutura<string>> = [
  ...CONSEJOS_SISMO_CO,
  ...CONSEJOS_INUNDACION_CO,
  ...CONSEJOS_DESLIZAMIENTO_CO,
  ...CONSEJOS_INCENDIO_FORESTAL_CO,
  ...CONSEJOS_TSUNAMI_CO,
  ...CONSEJOS_VOLCAN_CO,
  ...CONSEJOS_GLOBALES_SISMO,
  ...CONSEJOS_GLOBALES_INUNDACION,
  ...CONSEJOS_GLOBALES_DESLIZAMIENTO,
  ...CONSEJOS_GLOBALES_INCENDIO,
  ...CONSEJOS_GLOBALES_TSUNAMI,
  ...CONSEJOS_GLOBALES_VOLCAN,
];

const esTipoIncidenteVigente = (c: ConsejoDeAmenazaFutura<string>): c is Consejo =>
  (TIPOS_INCIDENTE as readonly string[]).includes(c.amenaza);

/** Lo que ya encaja en el modelo `Consejo` de hoy. */
export const CONSEJOS_BORRADOR_V1: readonly Consejo[] = TODOS_LOS_CONSEJOS_BORRADOR_V1.filter(esTipoIncidenteVigente);

/** Lo que espera a que M3a cree su tipo de amenaza. */
export const CONSEJOS_BORRADOR_ESPERAN_M3A: ReadonlyArray<ConsejoDeAmenazaFutura<string>> =
  TODOS_LOS_CONSEJOS_BORRADOR_V1.filter((c) => !esTipoIncidenteVigente(c));
