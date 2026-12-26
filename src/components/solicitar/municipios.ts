import { archivoPaisValido } from "../lugar/datos";
import { MAX_SUGERENCIAS, MIN_CONSULTA_MUNICIPIO } from "./constantes";

/** Municipio tal como lo devuelve GET /api/municipios. */
export interface Municipio {
  codDane: string;
  nombre: string;
  depto: string;
}

/** Lo mínimo de un municipio elegido: basta para enviarlo (código) y para mostrarlo (etiqueta). */
export interface MunicipioElegido {
  codDane: string;
  etiqueta: string;
}

export function elegirMunicipio(m: Municipio): MunicipioElegido {
  return { codDane: m.codDane, etiqueta: etiquetaMunicipio(m) };
}

/** Texto que se muestra en el campo al elegir. Es lo que la persona ve y lo que se guarda en el borrador. */
export function etiquetaMunicipio(m: Municipio): string {
  return `${m.nombre} — ${m.depto}`;
}

/**
 * ¿El municipio elegido es de otro departamento? Se compara por DATO, no por el texto de la etiqueta:
 * "Norte de Santander" termina en "SANTANDER" y "Valle del Cauca" en "CAUCA".
 */
export function esDeOtroDepartamento(municipios: readonly Municipio[], codDane: string, depto: string): boolean {
  return municipios.find((m) => m.codDane === codDane)?.depto !== depto;
}

/** Minúsculas y sin tildes: "bogota", "Bogotá" y "BOGOTÁ" son lo mismo para quien escribe con una mano. */
export function normalizarBusqueda(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function puntaje(nombre: string, depto: string, consulta: string): number {
  if (nombre.startsWith(consulta)) return 0;
  if (nombre.split(/[\s-]+/).some((palabra) => palabra.startsWith(consulta))) return 1;
  if (nombre.includes(consulta)) return 2;
  if (depto.startsWith(consulta)) return 3;
  if (depto.includes(consulta)) return 4;
  return -1;
}

/**
 * Sugerencias para lo escrito: primero el nombre que EMPIEZA igual, luego palabras internas
 * ("San José" al escribir "jose"), luego el departamento. A igual puntaje se conserva el orden
 * de entrada (la API ya viene ordenada por departamento y nombre).
 */
export function buscarMunicipios(
  municipios: readonly Municipio[],
  consulta: string,
  limite: number = MAX_SUGERENCIAS,
): Municipio[] {
  const q = normalizarBusqueda(consulta);
  if (q.length < MIN_CONSULTA_MUNICIPIO) return [];
  const encontrados: { m: Municipio; p: number; i: number }[] = [];
  municipios.forEach((m, i) => {
    const p = puntaje(normalizarBusqueda(m.nombre), normalizarBusqueda(m.depto), q);
    if (p >= 0) encontrados.push({ m, p, i });
  });
  encontrados.sort((a, b) => a.p - b.p || a.i - b.i);
  return encontrados.slice(0, limite).map((e) => e.m);
}

/** Valida la forma de la respuesta de la API: lo que no encaja se descarta en vez de romper la pantalla. */
export function municipiosDeRespuesta(cuerpo: unknown): Municipio[] {
  const data = typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as { data?: unknown }).data : null;
  if (!Array.isArray(data)) return [];
  return data.filter(
    (m): m is Municipio =>
      typeof m === "object" &&
      m !== null &&
      typeof (m as Municipio).codDane === "string" &&
      typeof (m as Municipio).nombre === "string" &&
      typeof (m as Municipio).depto === "string",
  );
}

/**
 * La lista completa (DIVIPOLA) desde el archivo público de /api/geo, el mismo que usa el asistente:
 * así el formulario escrito ofrece los mismos municipios. Vacío si la forma no encaja.
 */
export function municipiosDeGeo(cuerpo: unknown): Municipio[] {
  const archivo = archivoPaisValido(cuerpo);
  if (!archivo || archivo.particionado) return [];
  return archivo.adm1.flatMap((d) => (archivo.grupos[d.codigo] ?? []).map(([codDane, nombre]) => ({ codDane, nombre, depto: d.nombre })));
}
