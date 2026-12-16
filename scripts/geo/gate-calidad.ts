import { MAX_EDAD_SNAPSHOT_DIAS, UMBRAL_CAMBIO_VOLUMEN } from "./fuentes";
import { paisDeCodigo } from "./parsear-geonames";
import type {
  ArchivoSnapshot,
  FilaCobertura,
  MunicipioDane,
  PaisGeonames,
  ResultadoGate,
  ResultadoParseo,
  UnidadAdminGeonames,
  VerificacionGate,
} from "./tipos";

/**
 * Gate de calidad de 7 dimensiones (skill data-engineer; informe 03, sección 3.5).
 * Función pura: recibe lo ya leído y decide. "no_medido" es un estado honesto: no se marca "ok"
 * una dimensión que esta corrida no pudo observar.
 */

/** Cuadro generoso de Colombia continental e insular; fuera de él un centroide es sospechoso. */
const CAJA_COLOMBIA = { latMin: -5, latMax: 14, lngMin: -82, lngMax: -66 };

export interface EntradaGate {
  readonly paises: ResultadoParseo<PaisGeonames>;
  readonly admin1: ResultadoParseo<UnidadAdminGeonames>;
  readonly admin2: ResultadoParseo<UnidadAdminGeonames>;
  readonly municipiosDane?: ResultadoParseo<MunicipioDane>;
  readonly matriz: readonly FilaCobertura[];
  readonly snapshot: readonly ArchivoSnapshot[];
  /** Resultado de re-verificar la licencia en la fuente (fuente -> true si la huella sigue ahí). */
  readonly licenciasVerificadas: Readonly<Record<string, boolean>>;
  readonly ahora: Date;
  /** Matriz de la corrida anterior, para la dimensión de volumen. */
  readonly matrizPrevia?: readonly Pick<FilaCobertura, "iso2" | "n1" | "n2">[];
}

function duplicados(valores: readonly string[]): number {
  return valores.length - new Set(valores).size;
}

function completitud(e: EntradaGate): VerificacionGate {
  const descartadas =
    e.paises.descartadas + e.admin1.descartadas + e.admin2.descartadas + (e.municipiosDane?.descartadas ?? 0);
  const sinNombre = [...e.admin1.filas, ...e.admin2.filas].filter((u) => u.nombre === "").length;
  const vacia = e.paises.filas.length === 0 || e.admin1.filas.length === 0 || e.admin2.filas.length === 0;
  if (vacia) return { dimension: "completitud", estado: "falla", detalle: "Un archivo fuente llegó sin filas válidas." };
  const estado = descartadas + sinNombre > 0 ? "alerta" : "ok";
  return {
    dimension: "completitud",
    estado,
    detalle: `${descartadas} líneas descartadas por formato; ${sinNombre} unidades ADM1/ADM2 sin nombre.`,
  };
}

function unicidad(e: EntradaGate): VerificacionGate {
  const todas = [...e.admin1.filas, ...e.admin2.filas];
  const dupId = duplicados(todas.map((u) => u.geonameId));
  const dupCodigo =
    duplicados(e.admin1.filas.map((u) => u.codigo)) + duplicados(e.admin2.filas.map((u) => u.codigo));
  const dupDane = e.municipiosDane ? duplicados(e.municipiosDane.filas.map((m) => m.codMpio)) : 0;
  const total = dupId + dupCodigo + dupDane;
  return {
    dimension: "unicidad",
    estado: total > 0 ? "falla" : "ok",
    detalle: `${dupId} geonameId repetidos; ${dupCodigo} códigos GeoNames repetidos; ${dupDane} codMpio DANE repetidos.`,
  };
}

function rango(e: EntradaGate): VerificacionGate {
  if (!e.municipiosDane) {
    return {
      dimension: "rango",
      estado: "no_medido",
      detalle: "Las tablas ADM1/ADM2 de GeoNames no traen coordenadas; el rango solo se mide para DANE, que no se descargó.",
    };
  }
  const conCoord = e.municipiosDane.filas.filter((m) => m.lat !== null && m.lng !== null);
  const imposibles = conCoord.filter(
    (m) => Math.abs(m.lat as number) > 90 || Math.abs(m.lng as number) > 180,
  ).length;
  const fueraDeColombia = conCoord.filter(
    (m) =>
      (m.lat as number) < CAJA_COLOMBIA.latMin || (m.lat as number) > CAJA_COLOMBIA.latMax ||
      (m.lng as number) < CAJA_COLOMBIA.lngMin || (m.lng as number) > CAJA_COLOMBIA.lngMax,
  ).length;
  const sinCentroide = e.municipiosDane.filas.length - conCoord.length;
  const estado = imposibles > 0 ? "falla" : fueraDeColombia + sinCentroide > 0 ? "alerta" : "ok";
  return {
    dimension: "rango",
    estado,
    detalle:
      `DANE: ${conCoord.length}/${e.municipiosDane.filas.length} con centroide; ${imposibles} imposibles; ` +
      `${fueraDeColombia} fuera del cuadro de Colombia; ${sinCentroide} sin centroide. ` +
      "Centroides de otros países: no medidos (requieren los zips por país).",
  };
}

function referencial(e: EntradaGate): VerificacionGate {
  const conocidos = new Set(e.paises.filas.map((p) => p.iso2));
  const adminHuerfano = [...e.admin1.filas, ...e.admin2.filas].filter(
    (u) => !conocidos.has(paisDeCodigo(u.codigo)),
  ).length;
  const n2SinPadre = e.matriz.reduce((s, f) => s + f.n2SinPadre, 0);
  const paisesAfectados = e.matriz.filter((f) => f.n2SinPadre > 0).length;
  const mpioFueraDeDepto = (e.municipiosDane?.filas ?? []).filter(
    (m) => !m.codMpio.startsWith(m.codDepto),
  ).length;
  const estado = mpioFueraDeDepto > 0 ? "falla" : adminHuerfano + n2SinPadre > 0 ? "alerta" : "ok";
  return {
    dimension: "referencial",
    estado,
    detalle:
      `${n2SinPadre} unidades ADM2 sin ADM1 padre (${paisesAfectados} países); ` +
      `${adminHuerfano} unidades con país ausente de countryInfo; ${mpioFueraDeDepto} municipios DANE fuera de su departamento.`,
  };
}

function volumen(e: EntradaGate): VerificacionGate {
  if (!e.matrizPrevia) {
    return { dimension: "volumen", estado: "no_medido", detalle: "No hay matriz previa contra la cual comparar (primera corrida)." };
  }
  const previa = new Map(e.matrizPrevia.map((f) => [f.iso2, f]));
  const cambios = e.matriz.filter((f) => {
    const p = previa.get(f.iso2);
    if (!p) return false;
    const relativo = (a: number, b: number) => (b === 0 ? (a === 0 ? 0 : 1) : Math.abs(a - b) / b);
    return relativo(f.n1, p.n1) > UMBRAL_CAMBIO_VOLUMEN || relativo(f.n2, p.n2) > UMBRAL_CAMBIO_VOLUMEN;
  });
  return {
    dimension: "volumen",
    estado: cambios.length > 0 ? "alerta" : "ok",
    detalle: `${cambios.length} países cambian más de ${UMBRAL_CAMBIO_VOLUMEN * 100}% de filas frente a la matriz previa${
      cambios.length ? `: ${cambios.map((c) => c.iso2).join(", ")}` : ""
    }.`,
  };
}

function freshness(e: EntradaGate): VerificacionGate {
  // Solo GeoNames (publica a diario) debe ser reciente. DANE actualiza DIVIPOLA cuando crea o
  // renombra municipios (meses o años): exigirle 35 días falsearía el gate. Su edad se informa.
  const edadDias = (a: ArchivoSnapshot) =>
    a.modificadoEn === null ? null : (e.ahora.getTime() - new Date(a.modificadoEn).getTime()) / 86_400_000;
  const edadesGn = e.snapshot.filter((a) => a.fuente === "geonames").map(edadDias);
  if (edadesGn.length === 0 || edadesGn.some((d) => d === null)) {
    return { dimension: "freshness", estado: "no_medido", detalle: "GeoNames no envió Last-Modified en todos los archivos." };
  }
  const masVieja = Math.max(...(edadesGn as number[]));
  const dane = e.snapshot.find((a) => a.fuente === "dane-divipola");
  const edadDane = dane ? edadDias(dane) : null;
  return {
    dimension: "freshness",
    estado: masVieja > MAX_EDAD_SNAPSHOT_DIAS ? "falla" : "ok",
    detalle:
      `GeoNames: archivo más antiguo de ${masVieja.toFixed(1)} días (máximo ${MAX_EDAD_SNAPSHOT_DIAS}). ` +
      (edadDane === null ? "DANE: sin fecha de modificación." : `DANE (se informa, no se exige): última actualización hace ${Math.round(edadDane)} días.`),
  };
}

function lineage(e: EntradaGate): VerificacionGate {
  const sinHuella = e.snapshot.filter((a) => !/^[0-9a-f]{64}$/.test(a.sha256)).length;
  const licenciasRotas = Object.entries(e.licenciasVerificadas).filter(([, ok]) => !ok).map(([f]) => f);
  const estado = sinHuella > 0 || licenciasRotas.length > 0 || e.snapshot.length === 0 ? "falla" : "ok";
  return {
    dimension: "lineage",
    estado,
    detalle:
      `${e.snapshot.length} archivos con SHA-256 y URL; ${sinHuella} sin huella válida; ` +
      (licenciasRotas.length
        ? `licencia NO re-verificada en la fuente: ${licenciasRotas.join(", ")}.`
        : "licencias re-verificadas en la fuente."),
  };
}

export function evaluarGate(e: EntradaGate): ResultadoGate {
  const verificaciones = [completitud(e), unicidad(e), rango(e), referencial(e), volumen(e), freshness(e), lineage(e)];
  const estado = verificaciones.some((v) => v.estado === "falla")
    ? "falla"
    : verificaciones.some((v) => v.estado === "alerta")
      ? "alerta"
      : "ok";
  return { estado, verificaciones };
}
