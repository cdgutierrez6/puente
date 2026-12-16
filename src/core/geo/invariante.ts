/**
 * INVARIANTE Municipio <-> GeoUnidad (ADR-0004): para Colombia, cada Municipio DANE tiene
 * exactamente UNA GeoUnidad (por legacyCodDane) con el mismo centroide, y no sobra ninguna.
 *
 * Es la defensa contra "dos fuentes de verdad": si alguien edita Municipio sin resembrar
 * geo_unidad (o al revés), esto lo ve. Pura para poder probarla sin BD; `auditoria.ts` la
 * alimenta con filas reales y los tests de integración la ejecutan contra Postgres.
 */

export interface MunicipioParaInvariante {
  readonly codDane: string;
  readonly lat: number | null;
  readonly lng: number | null;
}

export interface UnidadParaInvariante {
  readonly legacyCodDane: string | null;
  readonly lat: number | null;
  readonly lng: number | null;
  /** Una unidad con `validoHasta` fue retirada de su fuente; no cuenta como "sobrante". */
  readonly validoHasta: Date | null;
}

export type TipoViolacion =
  | "municipio-sin-unidad"
  | "municipio-con-varias-unidades"
  | "unidad-sin-municipio"
  | "centroide-distinto";

export interface Violacion {
  readonly tipo: TipoViolacion;
  readonly codDane: string;
}

export function verificarInvarianteMunicipioGeoUnidad(
  municipios: readonly MunicipioParaInvariante[],
  unidades: readonly UnidadParaInvariante[],
): Violacion[] {
  const violaciones: Violacion[] = [];

  const unidadesPorCodigo = new Map<string, UnidadParaInvariante[]>();
  for (const u of unidades) {
    if (u.legacyCodDane === null) continue; // niveles sin equivalente DANE (país, departamento, otros países)
    const lista = unidadesPorCodigo.get(u.legacyCodDane) ?? [];
    lista.push(u);
    unidadesPorCodigo.set(u.legacyCodDane, lista);
  }

  const codigosMunicipio = new Set<string>();
  for (const m of municipios) {
    codigosMunicipio.add(m.codDane);
    const halladas = unidadesPorCodigo.get(m.codDane) ?? [];
    if (halladas.length === 0) violaciones.push({ tipo: "municipio-sin-unidad", codDane: m.codDane });
    else if (halladas.length > 1) violaciones.push({ tipo: "municipio-con-varias-unidades", codDane: m.codDane });
    else if (halladas[0].lat !== m.lat || halladas[0].lng !== m.lng) {
      violaciones.push({ tipo: "centroide-distinto", codDane: m.codDane });
    }
  }

  for (const [codigo, lista] of unidadesPorCodigo) {
    if (!codigosMunicipio.has(codigo) && lista.some((u) => u.validoHasta === null)) {
      violaciones.push({ tipo: "unidad-sin-municipio", codDane: codigo });
    }
  }
  return violaciones;
}
