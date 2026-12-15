import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo } from "@playwright/test";

/** WCAG 2.2 AA es el listón del proyecto: A + AA de 2.0, 2.1 y 2.2. */
const ETIQUETAS_WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Por debajo de "serious" se informa pero no se bloquea: es deuda visible, no un freno de CI. */
const IMPACTOS_BLOQUEANTES = new Set(["serious", "critical"]);

/**
 * Marcado que genera una librería y no controlamos: la atribución de MapLibre (enlace a
 * maplibre.org sin subrayado). La atribución de OpenStreetMap es obligatoria por licencia y su
 * HTML lo emite la librería; lo nuestro (marcadores, tabla, leyenda) sí se audita.
 */
const CONTROLES_DE_TERCEROS = [".maplibregl-ctrl-attrib"];

interface Violacion {
  id: string;
  impact?: string | null;
  help: string;
  nodes: Array<{ target: unknown }>;
}

function resumir(v: Violacion): string {
  const objetivos = v.nodes
    .slice(0, 3)
    .map((n) => (Array.isArray(n.target) ? n.target.join(" ") : String(n.target)))
    .join(" | ");
  return `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodo/s) → ${objetivos}`;
}

/**
 * Audita la página con axe. Falla con violaciones serious/critical; las menores quedan como
 * anotación del test (visibles en el reporte HTML) para no perder la deuda de vista.
 */
export async function expectAccesible(page: Page, info: TestInfo, opciones: { excluir?: string[] } = {}): Promise<void> {
  let constructor = new AxeBuilder({ page }).withTags(ETIQUETAS_WCAG);
  for (const selector of [...CONTROLES_DE_TERCEROS, ...(opciones.excluir ?? [])]) {
    constructor = constructor.exclude(selector);
  }

  const { violations } = await constructor.analyze();

  for (const v of violations.filter((x) => !IMPACTOS_BLOQUEANTES.has(x.impact ?? ""))) {
    info.annotations.push({ type: "axe-menor", description: resumir(v) });
  }
  const bloqueantes = violations.filter((x) => IMPACTOS_BLOQUEANTES.has(x.impact ?? ""));
  expect(bloqueantes.map(resumir), "violaciones axe serious/critical (WCAG 2.2 AA)").toEqual([]);
}
