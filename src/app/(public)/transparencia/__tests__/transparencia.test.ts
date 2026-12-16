import { existsSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { encontrarEmojis, RAIZ } from "@/__tests__/diseno/utiles";
import { encontrarJerga } from "@/content/glosario";
import { URL_REPOSITORIO } from "@/content/hoja-de-ruta";
import { METRICAS, type Metrica } from "../metricas";
import TransparenciaPage from "../page";

/**
 * INVARIANTES de /transparencia (T2.4): "ningún número sin fuente" y "no medido todavía es una
 * respuesta válida". `problemasDeMetrica` es pura para probarla también contra una métrica rota.
 */

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;

function problemasDeMetrica(m: Metrica, existe: (ruta: string) => boolean): string[] {
  const problemas: string[] = [];
  if (!existe(m.fuente)) problemas.push(`la fuente no existe: ${m.fuente}`);
  let texto: string;
  if (m.estado === "medido") {
    if (!FECHA_ISO.test(m.fecha) || Number.isNaN(Date.parse(m.fecha))) problemas.push("fecha inválida");
    if (!m.limite.trim()) problemas.push("sin 'lo que no demuestra'");
    if (m.naturaleza !== "real" && m.naturaleza !== "ejemplo") problemas.push("sin rótulo real/ejemplo");
    texto = `${m.valor} ${m.limite}`;
  } else {
    if (!m.motivo.trim()) problemas.push("sin motivo");
    texto = m.motivo;
  }
  problemas.push(...encontrarJerga(`${m.etiqueta} ${m.pregunta} ${texto}`).map((t) => `jerga o promesa: ${t}`));
  if (encontrarEmojis(`${m.etiqueta} ${texto}`).length > 0) problemas.push("contiene emojis");
  return problemas;
}

const existeEnRepo = (ruta: string) => existsSync(join(RAIZ, ruta));

describe("transparencia: métricas", () => {
  it("los ids son únicos y hay métricas en los tres estados", () => {
    const ids = METRICAS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of ["medido", "no-medido", "no-existe"] as const) expect(METRICAS.some((m) => m.estado === e), e).toBe(true);
  });

  it.each(METRICAS.map((m) => [m.id, m] as const))("%s: fuente real, fecha y rótulo, sin jerga", (_id, metrica) => {
    expect(problemasDeMetrica(metrica, existeEnRepo)).toEqual([]);
  });

  it("hoy ninguna métrica se presenta como dato de uso real (la versión pública es una demostración)", () => {
    expect(METRICAS.filter((m) => m.estado === "medido" && m.naturaleza === "real" && /casos|personas/i.test(m.valor))).toEqual([]);
  });

  it("NEGATIVO: detecta fuente inexistente, fecha inválida y una promesa", () => {
    const rota: Metrica = {
      id: "x",
      etiqueta: "Tiempo",
      pregunta: "¿Cuánto tarda?",
      estado: "medido",
      valor: "Ayuda en camino en 5 minutos",
      naturaleza: "real",
      fuente: "docs/no-existe.md",
      fecha: "ayer",
      limite: "",
    };
    const p = problemasDeMetrica(rota, existeEnRepo);
    expect(p.some((x) => x.includes("la fuente no existe"))).toBe(true);
    expect(p).toContain("fecha inválida");
    expect(p).toContain("sin 'lo que no demuestra'");
    expect(p.some((x) => x.startsWith("jerga o promesa"))).toBe(true);
  });
});

describe("/transparencia: página", () => {
  const html = renderToStaticMarkup(createElement(TransparenciaPage as () => never));

  it("un solo h1, id para saltar al contenido, y recuerda el 123", () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<main id="contenido"');
    expect(html).toContain("123");
  });

  it("dice que 'no medido todavía' es válido y muestra cada métrica con su fuente enlazada", () => {
    expect(html).toContain("No medido todavía");
    const items = html.split("<li ").slice(1).filter((li) => li.includes("shadow-elev-1"));
    expect(items.length).toBe(METRICAS.length);
    for (const li of items) expect(li).toContain(`href="${URL_REPOSITORIO}/blob/HEAD/`);
  });

  it("las métricas medidas muestran fecha y rótulo de naturaleza del dato", () => {
    for (const m of METRICAS.filter((x) => x.estado === "medido")) {
      expect(html).toContain(`dateTime="${m.fecha}"`);
    }
    expect(html).toMatch(/Dato de (uso real|ejemplo)/);
  });

  it("sin formularios, sin patrocinio ni donaciones, y sin jerga", () => {
    expect(html).not.toMatch(/<form/i);
    expect(html).not.toMatch(/sponsor|patrocin|donaci/i);
    expect(encontrarJerga(html.replace(/<[^>]+>/g, " "))).toEqual([]);
  });
});
