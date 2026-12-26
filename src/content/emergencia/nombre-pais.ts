import { OPCIONES_PAIS } from "./paises";

/** "para México"; un código que no está en la lista no inventa nombre. Pura. */
export function etiquetaDeLugar(codigo: string): string {
  const pais = OPCIONES_PAIS.find((o) => o.codigo === codigo);
  return pais ? `para ${pais.nombre}` : "para el lugar que indicaste";
}
