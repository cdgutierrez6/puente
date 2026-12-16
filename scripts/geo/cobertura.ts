import {
  DANE_DIVIPOLA,
  GEONAMES,
  PAISES_CON_FUENTE_OFICIAL,
  UMBRAL_PROVISIONAL_PADRE_VALIDO,
  type FuenteGeografica,
} from "./fuentes";
import { codigoPadreAdm1, paisDeCodigo } from "./parsear-geonames";
import { medirJson, medirNivel2 } from "./tamanos";
import type {
  FilaCobertura,
  FilaSelect,
  MunicipioDane,
  NivelSugerido,
  PaisGeonames,
  UnidadAdminGeonames,
} from "./tipos";

/** Clave de grupo para unidades nivel-2 cuyo ADM1 no existe: se miden, no se esconden. */
export const GRUPO_SIN_PADRE = "_sin-padre";

export interface EntradaMatriz {
  readonly paises: readonly PaisGeonames[];
  readonly admin1: readonly UnidadAdminGeonames[];
  readonly admin2: readonly UnidadAdminGeonames[];
  /** Municipios DANE; si falta, Colombia cae a GeoNames y la matriz lo declara en `fuente`. */
  readonly municipiosDane?: readonly MunicipioDane[];
}

function agruparPor<T>(items: readonly T[], clave: (t: T) => string): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const item of items) {
    const k = clave(item);
    const lista = mapa.get(k);
    if (lista) lista.push(item);
    else mapa.set(k, [item]);
  }
  return mapa;
}

function nivelSugerido(n1: number, n2: number, n2SinPadre: number): NivelSugerido {
  if (n1 === 0) return "solo-pais";
  if (n2 === 0) return "pais-region";
  const conPadre = (n2 - n2SinPadre) / n2;
  return conPadre >= UMBRAL_PROVISIONAL_PADRE_VALIDO ? "pais-region-municipio" : "pais-region";
}

interface DatosPais {
  readonly fuente: FuenteGeografica;
  readonly n1: number;
  readonly n2: number;
  readonly n2SinPadre: number;
  readonly filasN1: FilaSelect[];
  readonly gruposN2: Map<string, FilaSelect[]>;
}

function datosGeonames(
  adm1: readonly UnidadAdminGeonames[],
  adm2: readonly UnidadAdminGeonames[],
): DatosPais {
  const codigosAdm1 = new Set(adm1.map((u) => u.codigo));
  const gruposN2 = new Map<string, FilaSelect[]>();
  let n2SinPadre = 0;
  for (const u of adm2) {
    const padre = codigoPadreAdm1(u.codigo);
    const grupo = codigosAdm1.has(padre) ? padre : GRUPO_SIN_PADRE;
    if (grupo === GRUPO_SIN_PADRE) n2SinPadre++;
    const lista = gruposN2.get(grupo) ?? [];
    lista.push([u.geonameId, u.nombre]);
    gruposN2.set(grupo, lista);
  }
  return {
    fuente: GEONAMES,
    n1: adm1.length,
    n2: adm2.length,
    n2SinPadre,
    filasN1: adm1.map((u) => [u.geonameId, u.nombre]),
    gruposN2,
  };
}

function datosDane(municipios: readonly MunicipioDane[]): DatosPais {
  const porDepto = agruparPor(municipios, (m) => m.codDepto);
  const filasN1: FilaSelect[] = [...porDepto.entries()].map(([cod, ms]) => [cod, ms[0].departamento]);
  const gruposN2 = new Map<string, FilaSelect[]>();
  for (const [cod, ms] of porDepto) gruposN2.set(cod, ms.map((m) => [m.codMpio, m.nombre]));
  return {
    fuente: DANE_DIVIPOLA,
    n1: porDepto.size,
    n2: municipios.length,
    n2SinPadre: 0, // El departamento se deriva del propio municipio: no puede quedar huérfano.
    filasN1,
    gruposN2,
  };
}

/**
 * Construye una fila de la matriz por país de countryInfo. Colombia usa DANE cuando se entrega
 * `municipiosDane` (criterio de aceptación: "Colombia sigue saliendo de DANE"); el conteo de
 * GeoNames para CO queda como `contrasteGeonames`, útil para ver cuánto se desvía.
 */
export function construirMatriz(entrada: EntradaMatriz): FilaCobertura[] {
  const adm1PorPais = agruparPor(entrada.admin1, (u) => paisDeCodigo(u.codigo));
  const adm2PorPais = agruparPor(entrada.admin2, (u) => paisDeCodigo(u.codigo));

  return entrada.paises.map((p) => {
    const gn = datosGeonames(adm1PorPais.get(p.iso2) ?? [], adm2PorPais.get(p.iso2) ?? []);
    const usaOficial =
      PAISES_CON_FUENTE_OFICIAL[p.iso2] === "dane-divipola" && (entrada.municipiosDane?.length ?? 0) > 0;
    const d = usaOficial ? datosDane(entrada.municipiosDane ?? []) : gn;

    return {
      iso2: p.iso2,
      pais: p.nombre,
      fuente: d.fuente.id,
      licencia: d.fuente.licencia,
      atribucion: d.fuente.atribucion,
      n1: d.n1,
      n2: d.n2,
      n2SinPadre: d.n2SinPadre,
      nivelSugerido: nivelSugerido(d.n1, d.n2, d.n2SinPadre),
      tamanoN1: d.n1 > 0 ? medirJson(d.filasN1) : null,
      tamanoN2: d.n2 > 0 ? medirNivel2(d.gruposN2) : null,
      ...(usaOficial ? { contrasteGeonames: { n1: gn.n1, n2: gn.n2 } } : {}),
    };
  });
}

/** Tamaño de paises.json (el selector de país): una fila [iso2, nombre] por país. */
export function medirPaisesJson(paises: readonly PaisGeonames[]) {
  return medirJson(paises.map((p): FilaSelect => [p.iso2, p.nombre]));
}
