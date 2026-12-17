import { RUTAS_ATRAPADO } from "./textos";

/** Añade `?pais=XX` solo si no es Colombia: el país sale del EVENTO y se conserva entre pantallas. */
export function rutaConPais(ruta: string, pais: string, fragmento = ""): string {
  const consulta = pais.toUpperCase() === "CO" ? "" : `?pais=${encodeURIComponent(pais.toUpperCase())}`;
  return `${ruta}${consulta}${fragmento}`;
}

export { RUTAS_ATRAPADO };
