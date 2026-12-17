import { createHash } from "node:crypto";
import { SEPARADOR_RUTA } from "../ruta";
import {
  FORMATO_GEO,
  UMBRAL_SHARDS,
  type Adm1Publico,
  type ArchivoPais,
  type ArchivoShardAdm1,
  type EntradaPaisManifiesto,
  type FilaGeo,
  type FuentePais,
  type ManifiestoGeo,
  type UnidadParaPublicar,
} from "./formato";
import { archivoPais, archivoShard, esVersionValida, normalizarPais } from "./rutas";

/**
 * Construye (función PURA, sin disco ni BD) los archivos estáticos de una versión de la lectura
 * geográfica. Es la única fuente de verdad del formato: el escritor solo vuelca lo que devuelve.
 *
 * Determinista: misma entrada → mismos bytes (orden por punto de código, no por `localeCompare`,
 * que cambia con el ICU de la máquina). Así el `sha256` del manifiesto es reproducible y un
 * cambio real de datos es el único que cambia la versión.
 */

export interface EntradaConstruccion {
  readonly version: string;
  readonly generadoEn: string;
  readonly unidades: readonly UnidadParaPublicar[];
  readonly fuentes: Readonly<Record<string, FuentePais>>;
  /** Solo para pruebas; por defecto `UMBRAL_SHARDS`. */
  readonly umbralShards?: number;
}

export interface SnapshotGeo {
  readonly manifiesto: ManifiestoGeo;
  /** Ruta relativa a `public/geo/` → contenido JSON serializado. */
  readonly archivos: ReadonlyMap<string, string>;
}

const porCodigo = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const CONTROL = /[\u0000-\u001f\u007f]/;

function sha256(texto: string): string {
  return createHash("sha256").update(texto).digest("hex");
}

function serializar(valor: unknown): string {
  return JSON.stringify(valor); // sin espacios: cada byte cuenta en una señal mala
}

interface Adm1Acumulado {
  nombre: string;
  filas: FilaGeo[];
}

/** Agrupa por país → ADM1 → ADM2. Lanza con mensaje claro ante datos que romperían el invariante. */
function agruparPorPais(unidades: readonly UnidadParaPublicar[]): Map<string, Map<string, Adm1Acumulado>> {
  const paises = new Map<string, Map<string, Adm1Acumulado>>();
  const adm2Pendientes: { pais: string; adm1: string; codigo: string; nombre: string }[] = [];

  for (const u of unidades) {
    const pais = normalizarPais(u.paisIso2);
    if (!pais) throw new Error(`País inválido en la unidad "${u.ruta}": "${u.paisIso2}"`);
    if (u.nombre.trim() === "" || CONTROL.test(u.nombre)) throw new Error(`Nombre inválido en "${u.ruta}"`);
    const tramos = u.ruta.split(SEPARADOR_RUTA);
    if (tramos[0] !== pais) throw new Error(`La ruta "${u.ruta}" no empieza por su país "${pais}"`);
    const nivel = tramos.length - 1;
    if (nivel === 1) {
      const grupos = paises.get(pais) ?? new Map<string, Adm1Acumulado>();
      if (grupos.has(tramos[1])) throw new Error(`ADM1 duplicado: "${u.ruta}"`);
      grupos.set(tramos[1], { nombre: u.nombre, filas: [] });
      paises.set(pais, grupos);
    } else if (nivel === 2) {
      adm2Pendientes.push({ pais, adm1: tramos[1], codigo: tramos[2], nombre: u.nombre });
    }
    // Nivel 0 (el país) y nivel 3 (ADM3) no se publican: esta lectura es para elegir país/depto/municipio.
  }

  for (const p of adm2Pendientes) {
    const grupo = paises.get(p.pais)?.get(p.adm1);
    if (!grupo) throw new Error(`ADM2 huérfano: ${p.pais}/${p.adm1}/${p.codigo} no tiene su ADM1`);
    if (grupo.filas.some(([c]) => c === p.codigo)) throw new Error(`ADM2 duplicado: ${p.pais}/${p.adm1}/${p.codigo}`);
    grupo.filas.push([p.codigo, p.nombre]);
  }
  return paises;
}

export function construirSnapshotGeo(entrada: EntradaConstruccion): SnapshotGeo {
  if (!esVersionValida(entrada.version)) throw new Error(`Versión inválida: "${entrada.version}"`);
  const umbral = entrada.umbralShards ?? UMBRAL_SHARDS;
  const archivos = new Map<string, string>();
  const entradas: EntradaPaisManifiesto[] = [];

  const agrupado = agruparPorPais(entrada.unidades);
  for (const pais of [...agrupado.keys()].sort(porCodigo)) {
    const fuente = entrada.fuentes[pais];
    if (!fuente) throw new Error(`Falta licencia/atribución para ${pais}: no se publica un país sin ellas`);

    const grupos = agrupado.get(pais)!;
    const codigos = [...grupos.keys()].sort(porCodigo);
    for (const c of codigos) grupos.get(c)!.filas.sort((a, b) => porCodigo(a[0], b[0]));

    const adm1: Adm1Publico[] = codigos.map((c) => ({ codigo: c, nombre: grupos.get(c)!.nombre, total: grupos.get(c)!.filas.length }));
    const totalAdm2 = adm1.reduce((s, a) => s + a.total, 0);
    const particionado = totalAdm2 > umbral;

    const cabecera = { formato: FORMATO_GEO, version: entrada.version, pais } as const;
    let archivoDelPais: ArchivoPais;
    if (particionado) {
      archivoDelPais = { ...cabecera, particionado: true, adm1 };
      for (const c of codigos) {
        const shard: ArchivoShardAdm1 = { ...cabecera, adm1: c, filas: grupos.get(c)!.filas };
        archivos.set(archivoShard(entrada.version, pais, c), serializar(shard));
      }
    } else {
      const g: Record<string, readonly FilaGeo[]> = {};
      for (const c of codigos) g[c] = grupos.get(c)!.filas;
      archivoDelPais = { ...cabecera, particionado: false, adm1, grupos: g };
    }

    const contenido = serializar(archivoDelPais);
    archivos.set(archivoPais(entrada.version, pais), contenido);
    entradas.push({
      pais,
      particionado,
      bytes: Buffer.byteLength(contenido, "utf8"),
      sha256: sha256(contenido),
      totalAdm1: adm1.length,
      totalAdm2,
      ...fuente,
    });
  }

  return {
    manifiesto: { formato: FORMATO_GEO, version: entrada.version, generadoEn: entrada.generadoEn, paises: entradas },
    archivos,
  };
}
