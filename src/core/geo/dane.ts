import { createHash } from "node:crypto";
import { construirRuta } from "./ruta";

/**
 * Plan de `geo_unidad` para Colombia, derivado de las tablas DANE que ya existen
 * (Departamento / Municipio). DANE manda: GeoNames no aporta niveles 1-2 de CO, así que no puede
 * haber dos "Medellín" (ADR-0004). Este módulo es PURO: no toca la BD; `sincronizar.ts` aplica el plan.
 */

export const PAIS_COLOMBIA = "CO";
export const NOMBRE_PAIS_COLOMBIA = "Colombia";

export interface DepartamentoDane {
  readonly codDane: string; // 2 dígitos
  readonly nombre: string;
}

export interface MunicipioDane {
  readonly codDane: string; // 5 dígitos; embebe el departamento
  readonly codDepto: string;
  readonly nombre: string;
  readonly lat: number | null;
  readonly lng: number | null;
}

/** Unidad lista para insertar, SIN ids de BD: el padre se referencia por su `fuenteId` natural. */
export interface UnidadPlanificada {
  readonly nivel: 1 | 2;
  readonly ruta: string;
  readonly fuenteId: string; // codDane
  readonly codigoLocal: string;
  readonly nombre: string;
  readonly parentFuenteId: string | null; // null = cuelga del país
  readonly lat: number | null;
  readonly lng: number | null;
  readonly legacyCodDane: string | null; // solo nivel 2
}

export interface PlanGeoDane {
  readonly departamentos: readonly UnidadPlanificada[];
  readonly municipios: readonly UnidadPlanificada[];
  /** Huella de las filas de entrada: identifica la versión de la carga (ver `huellaEntrada`). */
  readonly sha256: string;
}

/** Serialización canónica (orden fijo) de lo que entra al plan; misma entrada ⇒ misma huella. */
export function huellaEntrada(deptos: readonly DepartamentoDane[], mpios: readonly MunicipioDane[]): string {
  const d = [...deptos].sort((a, b) => a.codDane.localeCompare(b.codDane)).map((x) => [x.codDane, x.nombre]);
  const m = [...mpios]
    .sort((a, b) => a.codDane.localeCompare(b.codDane))
    .map((x) => [x.codDane, x.codDepto, x.nombre, x.lat, x.lng]);
  return createHash("sha256").update(JSON.stringify({ d, m })).digest("hex");
}

export function planificarUnidadesDane(
  departamentos: readonly DepartamentoDane[],
  municipios: readonly MunicipioDane[],
): PlanGeoDane {
  // Un seed fallido deja las tablas vacías; planificar "nada" y luego marcar todo como retirado sería
  // un desastre silencioso. Se falla fuerte.
  if (departamentos.length === 0 || municipios.length === 0) {
    throw new Error("No hay departamentos o municipios DANE: corre `npm run seed:geo` antes de sembrar geo_unidad.");
  }
  const codigosDepto = new Set(departamentos.map((d) => d.codDane));

  const deptos: UnidadPlanificada[] = departamentos.map((d) => ({
    nivel: 1,
    ruta: construirRuta(PAIS_COLOMBIA, d.codDane),
    fuenteId: d.codDane,
    codigoLocal: d.codDane,
    nombre: d.nombre,
    parentFuenteId: null,
    lat: null, // Departamento no tiene centroide en DANE: no se inventa uno
    lng: null,
    legacyCodDane: null,
  }));

  const mpios: UnidadPlanificada[] = municipios.map((m) => {
    if (!codigosDepto.has(m.codDepto)) throw new Error(`Municipio ${m.codDane} apunta a un departamento inexistente: ${m.codDepto}`);
    if (!m.codDane.startsWith(m.codDepto)) throw new Error(`Municipio ${m.codDane} no embebe su departamento ${m.codDepto} (DIVIPOLA)`);
    return {
      nivel: 2,
      ruta: construirRuta(PAIS_COLOMBIA, m.codDepto, m.codDane),
      fuenteId: m.codDane,
      codigoLocal: m.codDane,
      nombre: m.nombre,
      parentFuenteId: m.codDepto,
      lat: m.lat,
      lng: m.lng,
      legacyCodDane: m.codDane,
    };
  });

  return { departamentos: deptos, municipios: mpios, sha256: huellaEntrada(departamentos, municipios) };
}
