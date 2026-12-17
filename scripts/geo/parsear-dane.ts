import type { MunicipioDane, ResultadoParseo } from "./tipos";

/**
 * DIVIPOLA (DANE) vía Socrata. Mismo contrato de campos que scripts/seed-geografia.ts; se
 * reimplementa aquí porque ese archivo instancia PrismaClient al importarse y esta ETL no toca
 * la base. Si DANE cambia los campos, hay que cambiar AMBOS (anotado en README.md).
 */

const RE_DPTO = /^\d{2}$/;
const RE_MPIO = /^\d{5}$/;

/** DANE entrega coordenadas con coma decimal ("6,246631"). */
export function parsearCoordenadaDane(valor: unknown): number | null {
  if (typeof valor !== "string" || valor.trim() === "") return null;
  const n = Number(valor.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function parsearMunicipiosDane(crudo: unknown): ResultadoParseo<MunicipioDane> {
  if (!Array.isArray(crudo)) throw new Error("Respuesta inesperada de DANE: no es un arreglo.");
  const filas: MunicipioDane[] = [];
  let descartadas = 0;
  for (const item of crudo) {
    const r = (item ?? {}) as Record<string, unknown>;
    const codDepto = r.cod_dpto;
    const codMpio = r.cod_mpio;
    const nombre = r.nom_mpio;
    const departamento = r.dpto;
    if (
      typeof codDepto !== "string" || !RE_DPTO.test(codDepto) ||
      typeof codMpio !== "string" || !RE_MPIO.test(codMpio) ||
      typeof nombre !== "string" || nombre.trim() === "" ||
      typeof departamento !== "string" || departamento.trim() === ""
    ) {
      descartadas++;
      continue;
    }
    filas.push({
      codDepto,
      departamento: departamento.trim(),
      codMpio,
      nombre: nombre.trim(),
      lat: parsearCoordenadaDane(r.latitud),
      lng: parsearCoordenadaDane(r.longitud),
    });
  }
  return { filas, descartadas };
}
