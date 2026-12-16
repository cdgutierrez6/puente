/**
 * Del JSON público de /api/geo (T3.3) a opciones del selector, más las URLs que se piden.
 *
 * Solo `import type` del formato: `@/core/geo/lectura` (el índice) arrastra `node:fs` y no puede
 * entrar al bundle del navegador. Los tipos se borran al compilar; el formato real vive allá.
 */
import type { ArchivoPais, ArchivoShardAdm1, FilaGeo } from "@/core/geo/lectura/formato";
import type { OpcionLugar } from "./tipos";

/** Mismo origen y ruta relativa: nunca un servicio externo (las coordenadas de SOS no se geocodifican fuera). */
export const urlArchivoPais = (pais: string) => `/api/geo/${encodeURIComponent(pais)}`;
export const urlShardAdm1 = (pais: string, adm1: string) =>
  `/api/geo/${encodeURIComponent(pais)}/${encodeURIComponent(adm1)}`;

const filaAOpcion = ([codigo, nombre]: FilaGeo, detalle?: string): OpcionLugar => ({ codigo, nombre, detalle });

const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null;

/** Valida la forma mínima: lo que no encaja se descarta con `null` en vez de romper la pantalla. */
export function archivoPaisValido(x: unknown): ArchivoPais | null {
  if (!esObjeto(x) || !Array.isArray(x.adm1)) return null;
  if (x.particionado === false && !esObjeto(x.grupos)) return null;
  if (x.particionado !== true && x.particionado !== false) return null;
  return x as unknown as ArchivoPais;
}

export function shardValido(x: unknown): ArchivoShardAdm1 | null {
  return esObjeto(x) && Array.isArray(x.filas) ? (x as unknown as ArchivoShardAdm1) : null;
}

/** Departamentos / regiones del país. */
export function opcionesDepartamentos(archivo: ArchivoPais): OpcionLugar[] {
  return archivo.adm1.map((d) => ({ codigo: d.codigo, nombre: d.nombre }));
}

/** Municipios de un departamento cuando el país vino en un solo archivo. Vacío si no hay datos. */
export function opcionesMunicipios(archivo: ArchivoPais, adm1: string, nombreDepartamento?: string): OpcionLugar[] {
  if (archivo.particionado) return [];
  return (archivo.grupos[adm1] ?? []).map((f) => filaAOpcion(f, nombreDepartamento));
}

/** Municipios de un shard (países grandes, un archivo por departamento). */
export function opcionesDeShard(shard: ArchivoShardAdm1, nombreDepartamento?: string): OpcionLugar[] {
  return shard.filas.map((f) => filaAOpcion(f, nombreDepartamento));
}
