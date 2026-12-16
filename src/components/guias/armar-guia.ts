/**
 * Arma lo que muestra la página de una amenaza (T10.15). Pura: recibe los datos por parámetro para
 * poder probar el camino feliz con consejos de prueba (juez 14 (c)6) sin tocar el registro real.
 *
 * Toda la seguridad vital descansa en una decisión: los consejos SOLO se obtienen por
 * `resolverConsejos`. Aquí no se lee el registro ni el catálogo de mensajes (que son borradores).
 */
import { fichaDeAmenaza, estadoEnModelo, type FuenteOficial, type IdAmenaza } from "@/content/amenazas";
import { resolverConsejos, DATOS_REGISTRADOS, type ConsejoMostrable, type ContextoGuia, type DatosGuia } from "@/content/guias/resolver";
import { AVISO_PENDIENTE_REVISION, type Amenaza, type FaseConsejo } from "@/content/guias/tipos";

/** Fases que se ven en una guía pública. "atrapado" vive en /sos, no aquí. */
export const FASES_DE_GUIA = ["antes", "durante", "despues"] as const satisfies readonly FaseConsejo[];
export type FaseDeGuia = (typeof FASES_DE_GUIA)[number];

export const TITULO_DE_FASE: Readonly<Record<FaseDeGuia, string>> = {
  antes: "Antes: cómo prepararte",
  durante: "Durante: qué hacer",
  despues: "Después: qué hacer",
};

export type GuiaDeAmenaza =
  | { estado: "pendiente"; aviso: string; autoridad: FuenteOficial | null }
  | {
      estado: "publicada";
      /** Solo las fases con al menos un consejo mostrable; el orden es antes, durante, después. */
      fases: Array<{ fase: FaseDeGuia; consejos: ConsejoMostrable[] }>;
      /** Las fases sin consejos publicados: la página dice "pendiente" en ellas, no las omite en silencio. */
      fasesPendientes: FaseDeGuia[];
      autoridad: FuenteOficial | null;
    };

/**
 * Enlace a la autoridad. Prefiere una fuente colombiana cuya página alguien abrió; si no, cualquiera
 * colombiana; si no, la primera del catálogo. `null` si el catálogo no trae ninguna (no se inventa).
 */
export function autoridadDeAmenaza(id: IdAmenaza): FuenteOficial | null {
  const fuentes = fichaDeAmenaza(id).fuentesOficiales;
  return (
    fuentes.find((f) => f.pais === "CO" && f.tipoAcceso === "pagina_abierta") ??
    fuentes.find((f) => f.pais === "CO") ??
    fuentes[0] ??
    null
  );
}

export function armarGuiaDeAmenaza(
  id: IdAmenaza,
  ctx: ContextoGuia,
  datos: DatosGuia = DATOS_REGISTRADOS,
): GuiaDeAmenaza {
  const autoridad = autoridadDeAmenaza(id);
  // Una amenaza "propuesta" aún no es un `TipoIncidente`: el resolver no puede tener consejos de ella
  // (el tipo `Amenaza` los excluye). Se declara pendiente en vez de forzar un tipo con un cast.
  if (estadoEnModelo(id) === "propuesto") return { estado: "pendiente", aviso: AVISO_PENDIENTE_REVISION, autoridad };

  const fases: Array<{ fase: FaseDeGuia; consejos: ConsejoMostrable[] }> = [];
  const fasesPendientes: FaseDeGuia[] = [];
  for (const fase of FASES_DE_GUIA) {
    const r = resolverConsejos(id as Amenaza, fase, ctx, datos);
    if (r.estado === "publicada") fases.push({ fase, consejos: r.consejos });
    else fasesPendientes.push(fase);
  }
  if (fases.length === 0) return { estado: "pendiente", aviso: AVISO_PENDIENTE_REVISION, autoridad };
  return { estado: "publicada", fases, fasesPendientes, autoridad };
}
