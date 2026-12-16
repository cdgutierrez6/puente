import { normalizarBusqueda } from "@/components/solicitar/municipios";
import { MAX_SUGERENCIAS_LUGAR } from "./modo";
import type { OpcionLugar } from "./tipos";

/**
 * Filtro por lo escrito, sin distinguir tildes ni mayúsculas ("bogota" encuentra "Bogotá").
 * Reutiliza `normalizarBusqueda` del combobox de municipios v1 (no se duplica: una sola regla).
 *
 * Orden: nombre que EMPIEZA igual, luego palabra interna ("San José" al escribir "jose"), luego
 * contiene, luego el detalle. A igual puntaje se conserva el orden de entrada (ya viene ordenado).
 */
function puntaje(nombre: string, detalle: string, consulta: string): number {
  if (nombre.startsWith(consulta)) return 0;
  if (nombre.split(/[\s-]+/).some((palabra) => palabra.startsWith(consulta))) return 1;
  if (nombre.includes(consulta)) return 2;
  if (detalle.includes(consulta)) return 3;
  return -1;
}

/** Sin texto escrito no hay filtro: se ofrecen las primeras opciones para poder elegir sin teclear. */
export function filtrarOpciones(
  opciones: readonly OpcionLugar[],
  consulta: string,
  limite: number = MAX_SUGERENCIAS_LUGAR,
): OpcionLugar[] {
  const q = normalizarBusqueda(consulta);
  if (q.length === 0) return opciones.slice(0, limite);
  const encontradas: { o: OpcionLugar; p: number; i: number }[] = [];
  opciones.forEach((o, i) => {
    const p = puntaje(normalizarBusqueda(o.nombre), normalizarBusqueda(o.detalle ?? ""), q);
    if (p >= 0) encontradas.push({ o, p, i });
  });
  encontradas.sort((a, b) => a.p - b.p || a.i - b.i);
  return encontradas.slice(0, limite).map((e) => e.o);
}
