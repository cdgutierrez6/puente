import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  ARCHIVOS_GEONAMES,
  BASE_GEONAMES,
  FUENTES,
  URL_DANE_MUNICIPIOS,
  type FuenteGeografica,
  type IdFuente,
} from "./fuentes";
import type { ArchivoSnapshot } from "./tipos";

/**
 * Único módulo con red y disco. Todo lo demás es puro. Descarga SOLO los tres archivos chicos de
 * GeoNames (~2,5 MB) y el JSON de DANE; los zips por país (hasta 403 MB) no se tocan.
 */

const TIMEOUT_MS = 60_000;

export function sha256(contenido: Buffer): string {
  return createHash("sha256").update(contenido).digest("hex");
}

async function pedir(url: string): Promise<{ cuerpo: Buffer; modificadoEn: string | null }> {
  let resp: Response;
  try {
    resp = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    throw new Error(`No se pudo contactar ${url}: ${(err as Error).message}`);
  }
  if (!resp.ok) throw new Error(`${url} respondió ${resp.status} ${resp.statusText}`);
  const lm = resp.headers.get("last-modified");
  const fecha = lm ? new Date(lm) : null;
  return {
    cuerpo: Buffer.from(await resp.arrayBuffer()),
    modificadoEn: fecha && !Number.isNaN(fecha.getTime()) ? fecha.toISOString() : null,
  };
}

export interface ArchivoDescargado {
  readonly rastro: ArchivoSnapshot;
  readonly texto: string;
}

async function bajar(
  fuente: IdFuente,
  archivo: string,
  url: string,
  dirCache: string,
  reusarCache: boolean,
): Promise<ArchivoDescargado> {
  const destino = path.join(dirCache, `${fuente}__${archivo}`);
  const metaPath = `${destino}.meta.json`;
  if (reusarCache) {
    try {
      const [cuerpo, meta] = await Promise.all([readFile(destino), readFile(metaPath, "utf8")]);
      return { rastro: JSON.parse(meta) as ArchivoSnapshot, texto: cuerpo.toString("utf8") };
    } catch {
      /* sin caché utilizable: se baja de nuevo */
    }
  }
  const { cuerpo, modificadoEn } = await pedir(url);
  const rastro: ArchivoSnapshot = {
    fuente,
    archivo,
    url,
    sha256: sha256(cuerpo),
    bytes: cuerpo.length,
    modificadoEn,
    descargadoEn: new Date().toISOString(),
  };
  await mkdir(dirCache, { recursive: true });
  await writeFile(destino, cuerpo);
  await writeFile(metaPath, JSON.stringify(rastro, null, 2));
  return { rastro, texto: cuerpo.toString("utf8") };
}

export async function descargarGeonames(dirCache: string, reusarCache: boolean) {
  const mapa = new Map<string, ArchivoDescargado>();
  for (const archivo of ARCHIVOS_GEONAMES) {
    mapa.set(archivo, await bajar("geonames", archivo, BASE_GEONAMES + archivo, dirCache, reusarCache));
  }
  return mapa;
}

export function descargarDane(dirCache: string, reusarCache: boolean) {
  return bajar("dane-divipola", "divipola-municipios.json", URL_DANE_MUNICIPIOS, dirCache, reusarCache);
}

/** Re-verifica en la fuente que su página de licencia siga diciendo lo que asumimos. */
export async function verificarLicencias(): Promise<Record<string, boolean>> {
  const resultado: Record<string, boolean> = {};
  for (const f of FUENTES) resultado[f.id] = await licenciaVigente(f);
  return resultado;
}

async function licenciaVigente(f: FuenteGeografica): Promise<boolean> {
  try {
    const { cuerpo } = await pedir(f.urlLicencia);
    return f.huellaLicencia.test(cuerpo.toString("utf8"));
  } catch {
    return false; // Si no se puede verificar, no se da por verificada.
  }
}
