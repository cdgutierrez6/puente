import { UMBRAL_K_ANONIMATO } from "../zones/contract";
import { padreDeRuta } from "./ruta";

/**
 * Roll-up del K-anonimato (ADR-0002 intacto, K=5; ADR-0004).
 *
 * Problema: una unidad pequeña con < K casos no se puede publicar (delataría a una persona), pero
 * suprimirla borra su señal del mapa. Solución: sus casos se SUMAN al padre (por `ruta`) y el padre
 * se publica si así llega a K; si no, sigue subiendo; si ni el país llega a K, se suprime.
 *
 * Garantía de privacidad que importa (y por la que no se publica "el padre completo"):
 * las celdas publicadas son una PARTICIÓN DISJUNTA. Si publicáramos un padre que incluye a un hijo
 * grande ya publicado, restando (padre − hijo) se recuperaría la suma de los hijos pequeños, que
 * es < K. Por eso la celda del padre contiene solo su "resto" (casos propios + hijos absorbidos).
 * Cada celda publicada tiene ≥ K casos y ninguna cuenta a nadie dos veces.
 */

/** Conteo de casos de UNA unidad (sin PII). `ruta` es la de geo_unidad. */
export interface ConteoUnidad {
  readonly ruta: string;
  readonly total: number;
  readonly criticos: number;
  readonly desactualizados: number;
}

export interface CeldaPublicable extends ConteoUnidad {
  /** true si la celda incluye casos absorbidos de unidades hijas más pequeñas. */
  readonly incluyeHijosAbsorbidos: boolean;
}

export interface ResultadoRollup {
  readonly celdas: readonly CeldaPublicable[];
  /** Casos que ni con roll-up alcanzaron K (suprimidos). Solo un número agregado, sin rutas. */
  readonly casosSuprimidos: number;
}

interface Acumulado {
  total: number;
  criticos: number;
  desactualizados: number;
  absorbio: boolean;
}

export function agregarConRollup(
  conteos: readonly ConteoUnidad[],
  k: number = UMBRAL_K_ANONIMATO,
): ResultadoRollup {
  if (!Number.isInteger(k) || k < 1) throw new Error(`K inválido: ${k}`);

  const porRuta = new Map<string, Acumulado>();
  const sumar = (ruta: string, c: Pick<Acumulado, "total" | "criticos" | "desactualizados">, absorbio: boolean) => {
    const a = porRuta.get(ruta) ?? { total: 0, criticos: 0, desactualizados: 0, absorbio: false };
    a.total += c.total;
    a.criticos += c.criticos;
    a.desactualizados += c.desactualizados;
    a.absorbio ||= absorbio;
    porRuta.set(ruta, a);
  };
  for (const c of conteos) {
    if (c.total <= 0) continue; // sin casos no hay celda que proteger
    sumar(c.ruta, c, false);
  }

  const celdas: CeldaPublicable[] = [];
  let casosSuprimidos = 0;

  // Nivel por nivel, del más profundo al país: cuando se decide un nivel, sus hijos ya se absorbieron.
  const profundidad = (r: string) => r.split("/").length;
  const masProfundo = Math.max(0, ...[...porRuta.keys()].map(profundidad));
  for (let p = masProfundo; p >= 1; p--) {
    for (const ruta of [...porRuta.keys()].filter((r) => profundidad(r) === p)) {
      const acum = porRuta.get(ruta);
      if (!acum) continue;
      porRuta.delete(ruta);
      if (acum.total >= k) {
        celdas.push({ ruta, total: acum.total, criticos: acum.criticos, desactualizados: acum.desactualizados, incluyeHijosAbsorbidos: acum.absorbio });
        continue;
      }
      const padre = padreDeRuta(ruta);
      if (padre === null) {
        casosSuprimidos += acum.total; // país con < K: no hay nada más arriba
        continue;
      }
      sumar(padre, acum, true);
    }
  }

  celdas.sort((a, b) => a.ruta.localeCompare(b.ruta));
  return { celdas, casosSuprimidos };
}
