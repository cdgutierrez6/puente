import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { META_COSTO_MENSUAL_CENTAVOS, PUBLICAR_META_MENSUAL, calcularMeta } from "../apoyo";
import {
  COSTO_ESTIMADO_MENSUAL_CENTAVOS,
  ETIQUETA_ESTADO,
  HITOS,
  LINEAS_DE_COSTO,
  TEXTOS_RENDICION,
  fechaLarga,
  pieDeCuentas,
  textosFijosDeRendicion,
  type Hito,
  type LineaDeCosto,
} from "../apoyo-hitos";

/**
 * Invariantes de la rendición de cuentas de /apoyar. Cada función de abajo recibe los datos como
 * parámetro para poder probarla también contra datos ROTOS a propósito (mutación): una prueba
 * que no puede ponerse roja no vigila nada.
 */
const RAIZ = process.cwd();

const metaEsSumaOnull = (meta: number | null, lineas: readonly LineaDeCosto[]) =>
  meta === null || meta === lineas.reduce((t, l) => t + l.centavos, 0);

const problemasDeLinea = (l: LineaDeCosto): string[] => {
  const p: string[] = [];
  if (l.precioFuentes.length === 0) p.push("sin fuente de precio");
  for (const f of [...l.precioFuentes, ...l.contextoFuentes]) if (!/^https:\/\//.test(f)) p.push(`fuente no https: ${f}`);
  const fechaOk = (f: string) => /^\d{4}-\d{2}-\d{2}$/.test(f);
  if (!fechaOk(l.fechaDelDato)) p.push(`fecha inválida: ${l.fechaDelDato}`);
  if (l.fechaVerificacion !== null && !fechaOk(l.fechaVerificacion)) p.push("fecha de verificación inválida");
  // "verificado" sin fecha real de verificación es justo la afirmación falsa que se corrigió.
  if (l.tipo === "verificado" && l.fechaVerificacion === null) p.push("verificado sin fechaVerificacion");
  if (l.tipo === "estimado" && l.fechaVerificacion !== null) p.push("estimado con fechaVerificacion");
  if (l.salvedad.trim() === "") p.push("sin salvedad");
  if (!Number.isInteger(l.centavos) || l.centavos <= 0) p.push("centavos no es entero positivo");
  if (l.tipo !== "verificado" && l.tipo !== "estimado") p.push("tipo sin rotular");
  return p;
};

const problemasDeHito = (h: Hito, existe: (ruta: string) => boolean): string[] => {
  const p: string[] = [];
  if (h.evidencia.length === 0) p.push("sin evidencia");
  if (!h.evidencia.some((e) => existe(e.ruta))) p.push("ninguna evidencia existe");
  for (const e of h.evidencia) if (!existe(e.ruta)) p.push(`no existe: ${e.ruta}`);
  if (h.costoMensualCentavos !== null && h.costoFuentes.length === 0) p.push("costo sin fuente");
  if (h.costoFuentes.some((f) => !f.startsWith("https://"))) p.push("fuente de costo no https");
  return p;
};

const existeEnRepo = (ruta: string) => existsSync(join(RAIZ, ruta));
const sinNumeros = (textos: readonly string[]) => textos.filter((t) => /\d/.test(t));

describe("líneas de costo", () => {
  it("hay líneas y ninguna tiene problemas", () => {
    expect(LINEAS_DE_COSTO.length).toBeGreaterThanOrEqual(4);
    expect(LINEAS_DE_COSTO.flatMap(problemasDeLinea)).toEqual([]);
  });
  it("NEGATIVO: detecta fuente http, fecha mala y falta de fuente", () => {
    const base = LINEAS_DE_COSTO[0];
    expect(problemasDeLinea({ ...base, precioFuentes: ["http://x.com"] })).not.toEqual([]);
    expect(problemasDeLinea({ ...base, fechaDelDato: "17/12/2026" })).not.toEqual([]);
    expect(problemasDeLinea({ ...base, precioFuentes: [] })).not.toEqual([]);
    expect(problemasDeLinea({ ...base, tipo: "verificado", fechaVerificacion: null })).toContain("verificado sin fechaVerificacion");
  });
  it("la suma es la que sale de las líneas (no un número escrito a mano)", () => {
    expect(COSTO_ESTIMADO_MENSUAL_CENTAVOS).toBe(LINEAS_DE_COSTO.reduce((t, l) => t + l.centavos, 0));
  });
  it("hay al menos una línea estimada y se rotula (la meta mezcla ambas)", () => {
    expect(LINEAS_DE_COSTO.some((l) => l.tipo === "estimado")).toBe(true);
  });
  it("el pie no afirma que se consultó nada mientras ninguna línea tenga fechaVerificacion", () => {
    const sinVerificar = LINEAS_DE_COSTO.map((l) => ({ ...l, tipo: "estimado" as const, fechaVerificacion: null }));
    expect(pieDeCuentas(sinVerificar)).not.toMatch(/oficiales|consultadas/i);
    expect(pieDeCuentas(sinVerificar)).toContain("estimadas");
    const confirmada = { ...LINEAS_DE_COSTO[0], tipo: "verificado" as const, fechaVerificacion: "2026-12-20" };
    expect(pieDeCuentas([confirmada])).toBe(TEXTOS_RENDICION.pieDeCuentasConfirmadas);
  });
});

describe("meta mensual", () => {
  it("es la suma de las líneas o es null", () => {
    expect(metaEsSumaOnull(META_COSTO_MENSUAL_CENTAVOS, LINEAS_DE_COSTO)).toBe(true);
  });
  it("publicada = suma exacta; sin publicar = null", () => {
    expect(META_COSTO_MENSUAL_CENTAVOS).toBe(PUBLICAR_META_MENSUAL ? COSTO_ESTIMADO_MENSUAL_CENTAVOS : null);
  });
  it("al publicarla, la meta es la suma de las líneas (suma independiente); sin publicar, null", () => {
    let suma = 0;
    for (const l of LINEAS_DE_COSTO) suma += l.centavos;
    expect(calcularMeta(true, LINEAS_DE_COSTO)).toBe(suma);
    expect(calcularMeta(false, LINEAS_DE_COSTO)).toBeNull();
  });
  it("NEGATIVO: una meta escrita a mano que no cuadra se detecta", () => {
    expect(metaEsSumaOnull(5000, LINEAS_DE_COSTO)).toBe(false);
    expect(metaEsSumaOnull(COSTO_ESTIMADO_MENSUAL_CENTAVOS, LINEAS_DE_COSTO)).toBe(true);
    expect(metaEsSumaOnull(null, LINEAS_DE_COSTO)).toBe(true);
  });
});

describe("hitos", () => {
  it("hay entre 4 y 6, con id único", () => {
    expect(HITOS.length).toBeGreaterThanOrEqual(4);
    expect(HITOS.length).toBeLessThanOrEqual(6);
    expect(new Set(HITOS.map((h) => h.id)).size).toBe(HITOS.length);
  });
  it("cada hito tiene evidencia y todas sus rutas existen en el repo", () => {
    expect(HITOS.flatMap((h) => problemasDeHito(h, existeEnRepo).map((x) => `${h.id}: ${x}`))).toEqual([]);
  });
  it("NEGATIVO: una ruta inexistente o un costo sin fuente se detectan", () => {
    const h = HITOS[1];
    expect(problemasDeHito(h, () => false)).not.toEqual([]);
    expect(problemasDeHito({ ...h, costoFuentes: [] }, existeEnRepo)).toContain("costo sin fuente");
    expect(problemasDeHito({ ...h, evidencia: [] }, existeEnRepo)).toContain("sin evidencia");
  });
  it("todo estado tiene etiqueta en texto", () => {
    for (const h of HITOS) expect(ETIQUETA_ESTADO[h.estado].corta.length).toBeGreaterThan(0);
  });
});

describe("textos de la sección", () => {
  const textos = textosFijosDeRendicion();
  it("no llevan números: toda cifra vive en un campo de datos con fuente", () => {
    expect(sinNumeros(textos)).toEqual([]);
  });
  it("NEGATIVO: el detector de números salta", () => {
    expect(sinNumeros(["Cuesta 20 USD"])).toEqual(["Cuesta 20 USD"]);
  });
  it("el pie deriva la fecha del dato, no de un texto escrito a mano", () => {
    expect(fechaLarga("2026-12-17")).toBe("17 de diciembre de 2026");
    const sinVerificar = LINEAS_DE_COSTO.map((l) => ({ ...l, tipo: "estimado" as const, fechaVerificacion: null }));
    expect(pieDeCuentas(sinVerificar)).toContain("17 de diciembre de 2026");
  });
  it("no llevan números escritos en letras (la cifra vive en un campo con fuente)", () => {
    const palabraNumero = /\b(?:cero|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|veinte|cien|mil|millón|millones)\b/i;
    expect(textos.filter((t) => palabraNumero.test(t))).toEqual([]);
    expect(palabraNumero.test("lo que se gasta hoy es cero")).toBe(true);
  });
  it("no comprometen una cadencia ('próxima actualización', 'cada mes publico')", () => {
    const cadencia = /pr[óo]xima actualizaci[óo]n|cada mes publico|publicaremos cada|todos los meses/i;
    expect(textos.filter((t) => cadencia.test(t))).toEqual([]);
    expect(cadencia.test("lo diremos en la próxima actualización")).toBe(true);
  });
  it("el estado de un hito sin trabajo en curso no dice 'En curso'", () => {
    for (const id of ["revision-legal", "revision-expertos"]) {
      expect(ETIQUETA_ESTADO[HITOS.find((h) => h.id === id)!.estado].corta).not.toBe("En curso");
    }
  });
  it("no prometen recompensas, factura, deducciones, plazos, testimonios ni 'lista para emergencias'", () => {
    const prohibido = /recompensa|beneficio exclusivo|factura(?!r)|deduc|lista para emergencias|testimonio|logo|prioridad de|a más tardar|para el (?:mes|año)|entregaremos|en \d+ (?:días|semanas|meses)/i;
    expect(textos.filter((x) => prohibido.test(x))).toEqual([]);
    expect(prohibido.test("Te daremos una recompensa")).toBe(true);
    expect(prohibido.test("lista para emergencias")).toBe(true);
  });
  it("el aviso de honestidad dice que no hay datos reales y que no hay organizaciones", () => {
    expect(TEXTOS_RENDICION.introSeccion).toContain("proyecto completo sin datos reales");
    expect(TEXTOS_RENDICION.avisoHonestidad).toContain("ningún convenio");
  });
});
