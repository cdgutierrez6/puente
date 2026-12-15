import { estiloContenido, estiloGrupo, estiloInsignia, estiloMarcador } from "./marcador";
import type { NivelZona } from "./zonas";

/** Muestra de marcador para la leyenda: misma forma y color que el del mapa, sin interacción. */
export function MuestraMarcador({ nivel, texto }: { nivel: NivelZona; texto?: string }) {
  return (
    <span aria-hidden="true" style={estiloMarcador(nivel, 32)}>
      <span style={estiloContenido(nivel)}>{texto}</span>
    </span>
  );
}

/** Muestra del marcador de grupo (zonas cercanas agrupadas) con su insignia de nivel. */
export function MuestraGrupo({ nivel, texto }: { nivel: NivelZona; texto: string }) {
  return (
    <span aria-hidden="true" style={{ ...estiloGrupo(), width: "36px", height: "36px" }}>
      {texto}
      <span style={estiloInsignia(nivel)} />
    </span>
  );
}
