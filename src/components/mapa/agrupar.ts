import { nivelDeZona, ordenarPorCriticidad, type NivelZona, type ZonaMapa } from "./zonas";

/**
 * Agrupación de zonas que se solaparían en pantalla. Lógica PURA (no importa MapLibre): quien
 * llama le pasa una función que proyecta lat/lng a píxeles del lienzo.
 *
 * Por qué existe: el seed y los eventos reales concentran municipios muy cercanos (Pereira,
 * Dosquebradas, Santa Rosa). Con marcadores de 32-56 px se tapaban entre sí: el de abajo era
 * inalcanzable con puntero y su botón incumplía WCAG 2.5.8 (objetivo mínimo). Agrupar garantiza
 * que dos marcadores visibles NUNCA se solapan, y acercar el mapa los separa.
 */

export interface Grupo {
  /** Estable entre renders con los mismos miembros: sirve para no reconstruir marcadores en vano. */
  id: string;
  /** Miembros por criticidad (el primero es la "semilla"). */
  zonas: ZonaMapa[];
  /** Posición del grupo = la de su zona más urgente: así un grupo de 1 queda exactamente en su sitio. */
  lat: number;
  lng: number;
  /** Nivel más urgente de los miembros: es el que comunica el grupo. */
  nivel: NivelZona;
}

export interface Punto {
  x: number;
  y: number;
}

/**
 * Distancia mínima (px) entre dos semillas. Debe ser >= que el marcador más grande (56 px) más
 * holgura para el aro de foco (3 px de cada lado); 64 lo cubre y deja aire visual.
 */
export const RADIO_AGRUPACION_PX = 64;

/** Con este zoom (o más) no se agrupa: zonas a esta escala ya están separadas o son el mismo punto. */
export const ZOOM_SIN_AGRUPAR = 12;

export function agruparZonas(
  zonas: readonly ZonaMapa[],
  proyectar: (zona: ZonaMapa) => Punto,
  opciones: { radioPx?: number; zoom: number },
): Grupo[] {
  const radio = opciones.radioPx ?? RADIO_AGRUPACION_PX;
  const ordenadas = ordenarPorCriticidad(zonas);
  const grupos: Grupo[] = [];

  if (opciones.zoom >= ZOOM_SIN_AGRUPAR) {
    return ordenadas.map((z) => crearGrupo([z]));
  }

  const puntos = new Map(ordenadas.map((z) => [z, proyectar(z)] as const));
  const asignada = new Set<ZonaMapa>();

  for (const semilla of ordenadas) {
    if (asignada.has(semilla)) continue;
    const p0 = puntos.get(semilla)!;
    const miembros = [semilla];
    asignada.add(semilla);
    for (const otra of ordenadas) {
      if (asignada.has(otra)) continue;
      const p = puntos.get(otra)!;
      if (Math.hypot(p.x - p0.x, p.y - p0.y) < radio) {
        miembros.push(otra);
        asignada.add(otra);
      }
    }
    grupos.push(crearGrupo(miembros));
  }
  return grupos;
}

function crearGrupo(miembros: ZonaMapa[]): Grupo {
  const semilla = miembros[0];
  return {
    id: miembros.map((z) => z.codMpio).sort().join("+"),
    zonas: miembros,
    lat: semilla.lat,
    lng: semilla.lng,
    // La semilla es la más urgente (ordenarPorCriticidad), así que su nivel es el del grupo.
    nivel: nivelDeZona(semilla),
  };
}

/** Frase para lector de pantalla de un grupo de varias zonas. */
export function resumenGrupo(g: Grupo): string {
  const nombres = g.zonas.map((z) => z.nombre).join(", ");
  const criticos = g.zonas.reduce((s, z) => s + z.criticos, 0);
  const total = g.zonas.reduce((s, z) => s + z.total, 0);
  const partes = [`Grupo de ${g.zonas.length} zonas cercanas: ${nombres}`, `${total} solicitudes activas en total`];
  if (criticos > 0) partes.push(`${criticos} ${criticos === 1 ? "crítica" : "críticas"}`);
  return `${partes.join(", ")}. Activa para acercar el mapa.`;
}
