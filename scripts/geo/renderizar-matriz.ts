import type { FilaCobertura, ResultadoGate } from "./tipos";

/** Informe legible de la matriz (Markdown). Puro: mismo input, mismo texto. */

const kb = (bytes: number) => (bytes / 1024).toFixed(1);

function celdaTamano(f: FilaCobertura): string {
  if (!f.tamanoN2) return f.tamanoN1 ? `${kb(f.tamanoN1.crudoBytes)} (solo N1)` : "-";
  const n2 = f.tamanoN2;
  const base = `${kb(n2.crudoBytes)} KB crudo / ${kb(n2.gzipBytes)} KB gzip`;
  return n2.estrategia === "shard-por-adm1"
    ? `${base}; ${n2.archivos} shards, mayor ${kb(n2.mayorShard.crudoBytes)} KB`
    : base;
}

export function resumenPorNivel(filas: readonly FilaCobertura[]) {
  return {
    total: filas.length,
    soloPais: filas.filter((f) => f.nivelSugerido === "solo-pais").length,
    paisRegion: filas.filter((f) => f.nivelSugerido === "pais-region").length,
    paisRegionMunicipio: filas.filter((f) => f.nivelSugerido === "pais-region-municipio").length,
  };
}

export function renderizarMatrizMarkdown(args: {
  readonly generadoEn: string;
  readonly filas: readonly FilaCobertura[];
  readonly gate: ResultadoGate;
  readonly paisesJson: { crudoBytes: number; gzipBytes: number };
}): string {
  const r = resumenPorNivel(args.filas);
  const orden = [...args.filas].sort((a, b) => b.n2 - a.n2 || a.iso2.localeCompare(b.iso2));
  const L: string[] = [
    "# Matriz de cobertura geográfica (generada)",
    "",
    `Generada: ${args.generadoEn}. NO editar a mano: se regenera con \`npm run geo:matriz\` (ver scripts/geo/README.md).`,
    "",
    "Los niveles \"sugeridos\" usan un umbral PROVISIONAL; esta matriz no autoriza a publicar un país ni a prometer \"todo el mundo\".",
    "",
    "## Resumen",
    "",
    `- Países/territorios en la matriz: ${r.total}`,
    `- Con 3 niveles utilizables (país, región, municipio): ${r.paisRegionMunicipio}`,
    `- Solo país y región: ${r.paisRegion}`,
    `- Solo país: ${r.soloPais}`,
    `- paises.json: ${kb(args.paisesJson.crudoBytes)} KB crudo / ${kb(args.paisesJson.gzipBytes)} KB gzip`,
    "",
    `## Gate de calidad: ${args.gate.estado.toUpperCase()}`,
    "",
    "| Dimensión | Estado | Detalle |",
    "|---|---|---|",
    ...args.gate.verificaciones.map((v) => `| ${v.dimension} | ${v.estado} | ${v.detalle} |`),
    "",
    "## Matriz (ordenada por unidades de nivel 2)",
    "",
    "| ISO | País | Fuente | Licencia | ADM1 | ADM2 | ADM2 sin padre | Nivel sugerido | Tamaño nivel 2 (medido) |",
    "|---|---|---|---|---:|---:|---:|---|---|",
    ...orden.map(
      (f) =>
        `| ${f.iso2} | ${f.pais} | ${f.fuente} | ${f.licencia} | ${f.n1} | ${f.n2} | ${f.n2SinPadre} | ${f.nivelSugerido} | ${celdaTamano(f)} |`,
    ),
    "",
    "## Atribución requerida (una por fuente; el texto exacto por fila está en el JSON)",
    "",
    ...[...new Map(args.filas.map((f) => [f.fuente, f.atribucion])).values()].map((a) => `- ${a}`),
    "",
  ];
  return L.join("\n");
}
