import { estiloContenido, estiloMarcador } from "./marcador";
import type { NivelZona } from "./zonas";

/** Muestra de marcador para la leyenda: misma forma y color que el del mapa, sin interacción. */
export function MuestraMarcador({ nivel, texto }: { nivel: NivelZona; texto?: string }) {
  return (
    <span aria-hidden="true" style={estiloMarcador(nivel, 32)}>
      <span style={estiloContenido(nivel)}>{texto}</span>
    </span>
  );
}
