/**
 * Proveedor de tiles del mapa, configurable por entorno (NEXT_PUBLIC_TILES_URL).
 *
 * Por qué: tile.openstreetmap.org es el servidor COMUNITARIO de OSM y su política de uso no
 * admite tráfico de producción sostenido. Al desplegar, el dueño pone aquí su proveedor
 * (MapTiler, Stadia, un servidor propio...) sin tocar código. Si el valor falta o es inválido
 * se usa el proveedor por defecto y se avisa: un typo en el entorno nunca deja el mapa sin base.
 *
 * Esta función es pura (sin leer `process.env`) para poder probarla; quien la llama pasa el valor.
 */

export interface ConfigTiles {
  /** Plantilla XYZ con {z}/{x}/{y}. */
  plantilla: string;
  /** Texto de atribución legal que el mapa debe mostrar. */
  atribucion: string;
  /** true si se cayó al proveedor por defecto porque el valor configurado no servía. */
  usoPorDefecto: boolean;
  /** Motivo legible del descarte, solo si había un valor configurado inválido. */
  advertencia?: string;
}

export interface EntradaTiles {
  /** Valor crudo de NEXT_PUBLIC_TILES_URL (puede faltar). */
  url: string | undefined;
  /** Valor crudo de NEXT_PUBLIC_TILES_ATTRIBUTION (puede faltar). */
  atribucion: string | undefined;
  porDefecto: { plantilla: string; atribucion: string };
}

const PLACEHOLDERS = ["{z}", "{x}", "{y}"] as const;

/** Devuelve el motivo por el que la plantilla no sirve, o null si es válida. */
export function motivoPlantillaInvalida(plantilla: string): string | null {
  const faltan = PLACEHOLDERS.filter((p) => !plantilla.includes(p));
  if (faltan.length > 0) return `falta ${faltan.join(", ")} en la plantilla`;
  let url: URL;
  try {
    // Los marcadores {z} no son válidos en una URL: se sustituyen solo para analizarla.
    url = new URL(plantilla.replace(/\{[zxy]\}/g, "0"));
  } catch {
    return "no es una URL válida";
  }
  // Tiles por http se bloquean como contenido mixto y exponen el uso del mapa.
  if (url.protocol !== "https:") return "debe usar https";
  return null;
}

/** Origen (esquema + host) de una plantilla válida; lo necesita la CSP (img-src/connect-src). */
export function origenDeTiles(plantilla: string): string {
  return new URL(plantilla.replace(/\{[zxy]\}/g, "0")).origin;
}

export function resolverTiles({ url, atribucion, porDefecto }: EntradaTiles): ConfigTiles {
  const valor = url?.trim();
  if (!valor) return { ...porDefecto, usoPorDefecto: true };

  const motivo = motivoPlantillaInvalida(valor);
  if (motivo) {
    return { ...porDefecto, usoPorDefecto: true, advertencia: `NEXT_PUBLIC_TILES_URL ignorada: ${motivo}` };
  }
  // Sin atribución propia NO se hereda la del proveedor por defecto: sería falsa para otro proveedor.
  return { plantilla: valor, atribucion: atribucion?.trim() || "© Proveedor de mapas", usoPorDefecto: false };
}
