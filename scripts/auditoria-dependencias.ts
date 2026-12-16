/**
 * Evaluación PURA del informe de `npm audit --omit=dev --json` con riesgos aceptados explícitos.
 *
 * Por qué no `npm audit --audit-level=high` a secas: hay avisos altos sin arreglo SIN salto mayor
 * de versión (ver docs/DEUDA.md). Dejar el job rojo indefinidamente enseña a ignorarlo; silenciar
 * TODO (`|| true`) lo vuelve decorativo. Término medio: cada aviso aceptado se nombra por su GHSA,
 * con razón y FECHA LÍMITE. Un aviso nuevo falla el job; uno aceptado cuya fecha pasó, también.
 */

export interface RiesgoAceptado {
  /** Identificador del aviso, p. ej. "GHSA-xxxx-xxxx-xxxx". */
  ghsa: string;
  paquete: string;
  /** Por qué se acepta y qué lo mitiga (queda en el log del CI). */
  razon: string;
  /** Fecha (YYYY-MM-DD) a partir de la cual deja de aceptarse y el job vuelve a fallar. */
  revisarAntesDe: string;
}

/** Mantener en sincronía con la tabla "Riesgos aceptados" de docs/DEUDA.md. */
export const RIESGOS_ACEPTADOS: readonly RiesgoAceptado[] = [
  {
    ghsa: "GHSA-mrhx-c7xc-m3w5",
    paquete: "zod",
    razon:
      "Afecta a $ZodArray de zod 4.x (<4.6.6). Puente usa zod 3.25 con la API v3 (sin 'zod/v4') y los z.array(...) de src/ llevan .max() (verificado por búsqueda el 2026-12-15, no por test); el único arreglo es el salto mayor 3→4.",
    revisarAntesDe: "2027-02-15",
  },
];

export type Severidad = "info" | "low" | "moderate" | "high" | "critical";
const ORDEN: Record<Severidad, number> = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

interface ViaAviso {
  name: string;
  severity: Severidad;
  url: string;
  title: string;
}
interface InformeAudit {
  vulnerabilities?: Record<string, { via: Array<string | ViaAviso> }>;
}

export interface ResultadoAuditoria {
  /** Avisos de severidad >= umbral que NO están aceptados (o cuya aceptación venció). */
  fallos: string[];
  /** Avisos aceptados vigentes (se imprimen para que el riesgo siga visible). */
  aceptados: string[];
}

const ghsaDe = (url: string): string => url.split("/").pop() ?? url;

export function evaluarAuditoria(
  informe: InformeAudit,
  hoy: Date,
  aceptados: readonly RiesgoAceptado[] = RIESGOS_ACEPTADOS,
  umbral: Severidad = "high",
): ResultadoAuditoria {
  const fallos: string[] = [];
  const vigentes: string[] = [];
  const vistos = new Set<string>();

  for (const v of Object.values(informe.vulnerabilities ?? {})) {
    for (const via of v.via) {
      // Una `via` de tipo string solo apunta a otro paquete: el aviso real está en su propia entrada.
      if (typeof via === "string" || ORDEN[via.severity] < ORDEN[umbral]) continue;
      const id = ghsaDe(via.url);
      if (vistos.has(id)) continue;
      vistos.add(id);

      const regla = aceptados.find((a) => a.ghsa === id);
      if (!regla) {
        fallos.push(`${id} (${via.severity}) en ${via.name}: ${via.title} — NO está aceptado`);
      } else if (hoy >= new Date(`${regla.revisarAntesDe}T00:00:00Z`)) {
        fallos.push(`${id} en ${via.name}: la aceptación venció el ${regla.revisarAntesDe}; revisar o renovar con fundamento`);
      } else {
        vigentes.push(`${id} en ${via.name} aceptado hasta ${regla.revisarAntesDe}: ${regla.razon}`);
      }
    }
  }
  return { fallos, aceptados: vigentes };
}
