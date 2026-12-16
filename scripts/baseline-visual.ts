/**
 * Línea base visual y de peso de la v1 (tarea T0.1 del plan maestro).
 *
 * POR QUÉ existe: el rediseño v2 se escribió sin ver la app renderizada y sus umbrales de peso
 * (JS, fuentes, Lighthouse) eran propuestas. Este script mide la v1 tal como se despliega, deja
 * las capturas y las cifras versionadas, y permite repetir la medición con el MISMO método tras
 * cada iteración (T1.1 compara contra estas capturas; T2.1 contra este LCP).
 *
 * QUÉ mide, por ruta:
 *   - Capturas de página completa en 320x568, 390x844 y 1280x800, en tema claro y oscuro
 *     (el oscuro solo con --con-oscuro: la v1 no lo tiene).
 *   - Peso de la carga inicial a 390x844: JS, CSS, fuentes e imágenes, en bytes crudos y en gzip
 *     (nivel 9, comparable con el presupuesto "<=100 KB gz" de la DoD). Se cuenta lo que el
 *     navegador descarga hasta el evento `load`, sin interactuar.
 *   - LCP y CLS reales del navegador (PerformanceObserver), como dato complementario: la cifra
 *     oficial de rendimiento es la de Lighthouse.
 *   - Opcional (--lighthouse): Lighthouse móvil, varias corridas, mediana por ruta.
 *
 * USO (contra la app YA CONSTRUIDA: `next build` + `next start`; el modo dev falsea el peso):
 *   npx tsx scripts/baseline-visual.ts --base-url http://127.0.0.1:3000 [--out <carpeta>]
 *       [--chromium <ruta a chrome>] [--con-oscuro] [--lighthouse] [--lh-runs 3]
 *
 * Lighthouse NO es dependencia del repo (regla: sin dependencias nuevas sin justificar): con
 * --lighthouse se invoca `lighthouse` desde el PATH o desde la variable LIGHTHOUSE_BIN
 * (p. ej. instalado en una carpeta temporal fuera del proyecto).
 *
 * No toca la base de datos ni escribe fuera de --out. No usa credenciales: solo rutas públicas.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { chromium, type Browser, type Page } from "@playwright/test";

// ---------------------------------------------------------------------------------------------
// Configuración de la medición (una sola fuente de verdad: lo que cambia aquí cambia el método).
// ---------------------------------------------------------------------------------------------

/** Rutas que pide el plan: portada, solicitud, mapa y recursos. */
export const RUTAS_BASELINE = [
  { ruta: "/", nombre: "inicio" },
  { ruta: "/solicitar", nombre: "solicitar" },
  { ruta: "/mapa", nombre: "mapa" },
  { ruta: "/recursos", nombre: "recursos" },
] as const;

/** Tamaños del plan: móvil mínimo, iPhone y portátil (subconjunto de e2e/support/matriz.ts). */
export const VISTAS_BASELINE = [
  { ancho: 320, alto: 568 },
  { ancho: 390, alto: 844 },
  { ancho: 1280, alto: 800 },
] as const;

export type Tema = "claro" | "oscuro";

/**
 * La v1 NO tiene tema oscuro: su `@media (prefers-color-scheme: dark)` solo aplica con
 * `html[data-ui="v2"]`, así que en v1 las capturas "oscuro" salen byte a byte idénticas a las
 * "claro" (se comprobó con md5 en la primera corrida). Por eso la línea base es solo clara;
 * `--con-oscuro` añade el tema oscuro para medir la v2 cuando exista.
 */
export const TEMAS_V1: readonly Tema[] = ["claro"];
export const TEMAS_CON_OSCURO: readonly Tema[] = ["claro", "oscuro"];

/** Vista en la que se mide el peso: el caso de uso real (móvil de una persona afectada). */
const VISTA_PESO = { ancho: 390, alto: 844 } as const;

export type CategoriaRecurso = "js" | "css" | "fuente" | "imagen" | "documento" | "otro";

export interface RecursoMedido {
  url: string;
  categoria: CategoriaRecurso;
  bytesCrudos: number;
  bytesGzip: number;
}

export interface PesoRuta {
  ruta: string;
  js: { archivos: number; crudos: number; gzip: number };
  css: { archivos: number; crudos: number; gzip: number };
  fuentes: { archivos: number; bytes: number };
  imagenes: { archivos: number; bytes: number };
  documentoGzip: number;
  lcpMs: number | null;
  cls: number | null;
  recursos: RecursoMedido[];
}

// ---------------------------------------------------------------------------------------------
// Funciones puras (testeables sin navegador).
// ---------------------------------------------------------------------------------------------

/** Clasifica un recurso por su tipo MIME y, si no alcanza, por su extensión. */
export function clasificarRecurso(url: string, contentType: string): CategoriaRecurso {
  const tipo = contentType.toLowerCase();
  const ruta = new URL(url).pathname.toLowerCase();
  if (tipo.includes("javascript") || ruta.endsWith(".js")) return "js";
  if (tipo.includes("text/css") || ruta.endsWith(".css")) return "css";
  if (tipo.includes("font") || /\.(woff2?|ttf|otf)$/.test(ruta)) return "fuente";
  if (tipo.startsWith("image/")) return "imagen";
  if (tipo.includes("text/html")) return "documento";
  return "otro";
}

/** Mediana de una lista no vacía (promedio de los dos centrales si el largo es par). */
export function mediana(valores: readonly number[]): number {
  if (valores.length === 0) throw new Error("mediana: lista vacía");
  const orden = [...valores].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 === 1 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

/** Suma de un campo numérico sobre los recursos de una categoría. */
function sumar(
  recursos: readonly RecursoMedido[],
  categoria: CategoriaRecurso,
  campo: "bytesCrudos" | "bytesGzip",
): number {
  return recursos.filter((r) => r.categoria === categoria).reduce((total, r) => total + r[campo], 0);
}

/** Agrega los recursos medidos en el resumen por categoría que usa la tabla. */
export function resumirPeso(
  ruta: string,
  recursos: readonly RecursoMedido[],
  lcpMs: number | null,
  cls: number | null,
): PesoRuta {
  const cuenta = (c: CategoriaRecurso) => recursos.filter((r) => r.categoria === c).length;
  return {
    ruta,
    js: { archivos: cuenta("js"), crudos: sumar(recursos, "js", "bytesCrudos"), gzip: sumar(recursos, "js", "bytesGzip") },
    css: { archivos: cuenta("css"), crudos: sumar(recursos, "css", "bytesCrudos"), gzip: sumar(recursos, "css", "bytesGzip") },
    // Las fuentes (woff2) ya vienen comprimidas: gzip no las reduce, se informa el tamaño crudo.
    fuentes: { archivos: cuenta("fuente"), bytes: sumar(recursos, "fuente", "bytesCrudos") },
    imagenes: { archivos: cuenta("imagen"), bytes: sumar(recursos, "imagen", "bytesCrudos") },
    documentoGzip: sumar(recursos, "documento", "bytesGzip"),
    lcpMs,
    cls,
    recursos: [...recursos],
  };
}

export interface ResumenLighthouse {
  rendimiento: number;
  accesibilidad: number;
  mejoresPracticas: number;
  seo: number;
  lcpMs: number;
  fcpMs: number;
  tbtMs: number;
  cls: number;
  speedIndexMs: number;
}

/** Extrae lo que importa de un informe JSON de Lighthouse (puntajes 0-100 y métricas en ms). */
export function resumirLighthouse(informe: unknown): ResumenLighthouse {
  const r = informe as {
    categories: Record<string, { score: number | null }>;
    audits: Record<string, { numericValue?: number }>;
  };
  const puntaje = (id: string): number => {
    const valor = r.categories[id]?.score;
    if (valor === null || valor === undefined) throw new Error(`Lighthouse sin puntaje para "${id}"`);
    return Math.round(valor * 100);
  };
  const metrica = (id: string): number => {
    const valor = r.audits[id]?.numericValue;
    if (valor === undefined) throw new Error(`Lighthouse sin métrica "${id}"`);
    return valor;
  };
  return {
    rendimiento: puntaje("performance"),
    accesibilidad: puntaje("accessibility"),
    mejoresPracticas: puntaje("best-practices"),
    seo: puntaje("seo"),
    lcpMs: Math.round(metrica("largest-contentful-paint")),
    fcpMs: Math.round(metrica("first-contentful-paint")),
    tbtMs: Math.round(metrica("total-blocking-time")),
    cls: Number(metrica("cumulative-layout-shift").toFixed(3)),
    speedIndexMs: Math.round(metrica("speed-index")),
  };
}

/** Mediana campo a campo de varias corridas: una corrida suelta de Lighthouse es ruido. */
export function medianaLighthouse(corridas: readonly ResumenLighthouse[]): ResumenLighthouse {
  const campo = (f: (c: ResumenLighthouse) => number) => mediana(corridas.map(f));
  return {
    rendimiento: campo((c) => c.rendimiento),
    accesibilidad: campo((c) => c.accesibilidad),
    mejoresPracticas: campo((c) => c.mejoresPracticas),
    seo: campo((c) => c.seo),
    lcpMs: campo((c) => c.lcpMs),
    fcpMs: campo((c) => c.fcpMs),
    tbtMs: campo((c) => c.tbtMs),
    cls: Number(campo((c) => c.cls).toFixed(3)),
    speedIndexMs: campo((c) => c.speedIndexMs),
  };
}

/** Nombre de archivo de una captura: estable, para poder comparar contra la misma en T1.1. */
export function nombreCaptura(nombreRuta: string, ancho: number, tema: Tema): string {
  return `${nombreRuta}-${ancho}-${tema}.png`;
}

const kb = (bytes: number): string => (bytes / 1024).toFixed(1);

/** Tabla Markdown del peso de la carga inicial (la que se pega en el README de la línea base). */
export function tablaPeso(pesos: readonly PesoRuta[]): string {
  const filas = pesos.map(
    (p) =>
      `| \`${p.ruta}\` | ${p.js.archivos} | ${kb(p.js.crudos)} | ${kb(p.js.gzip)} | ${kb(p.css.gzip)} | ${p.fuentes.archivos} | ${kb(p.fuentes.bytes)} | ${kb(p.imagenes.bytes)} | ${p.lcpMs ?? "n/d"} | ${p.cls ?? "n/d"} |`,
  );
  return [
    "| Ruta | JS (archivos) | JS crudo KB | JS gzip KB | CSS gzip KB | Fuentes (archivos) | Fuentes KB | Imágenes KB | LCP ms | CLS |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...filas,
  ].join("\n");
}

/** Tabla Markdown de Lighthouse (mediana de N corridas por ruta). */
export function tablaLighthouse(filas: readonly { ruta: string; mediana: ResumenLighthouse }[]): string {
  const cuerpo = filas.map(
    ({ ruta, mediana: m }) =>
      `| \`${ruta}\` | ${m.rendimiento} | ${m.accesibilidad} | ${m.mejoresPracticas} | ${m.seo} | ${m.lcpMs} | ${m.fcpMs} | ${m.tbtMs} | ${m.cls} | ${m.speedIndexMs} |`,
  );
  return [
    "| Ruta | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP ms | FCP ms | TBT ms | CLS | Speed Index ms |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ...cuerpo,
  ].join("\n");
}

// ---------------------------------------------------------------------------------------------
// Medición con navegador.
// ---------------------------------------------------------------------------------------------

interface Opciones {
  baseUrl: string;
  salida: string;
  chromium: string | undefined;
  temas: readonly Tema[];
  lighthouse: boolean;
  corridasLighthouse: number;
}

function leerOpciones(argv: readonly string[]): Opciones {
  const valor = (bandera: string): string | undefined => {
    const i = argv.indexOf(bandera);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const baseUrl = valor("--base-url") ?? "http://127.0.0.1:3000";
  const corridas = Number(valor("--lh-runs") ?? "3");
  if (!Number.isInteger(corridas) || corridas < 1) throw new Error("--lh-runs debe ser un entero >= 1");
  return {
    baseUrl: baseUrl.replace(/\/$/, ""),
    salida: path.resolve(valor("--out") ?? "docs/investigacion-2026-12/baseline"),
    chromium: valor("--chromium") ?? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    temas: argv.includes("--con-oscuro") ? TEMAS_CON_OSCURO : TEMAS_V1,
    lighthouse: argv.includes("--lighthouse"),
    corridasLighthouse: corridas,
  };
}

/** Margen para que hidraten los componentes de cliente y terminen los fetch de arranque. */
const REPOSO_MS = 2_000;

/**
 * Espera a las fuentes web (una captura con la fuente de respaldo no es la v1 real) y deja un
 * reposo fijo. No se usa `networkidle`: en `/solicitar` nunca se alcanza (prefetch RSC y fetch
 * de municipios) y la medición expiraba; un reposo acotado es determinista.
 */
async function esperarFuentesYReposo(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(REPOSO_MS);
}

async function capturarRuta(
  browser: Browser,
  opciones: Opciones,
  ruta: string,
  nombreRuta: string,
): Promise<void> {
  for (const tema of opciones.temas) {
    for (const vista of VISTAS_BASELINE) {
      const contexto = await browser.newContext({
        viewport: { width: vista.ancho, height: vista.alto },
        colorScheme: tema === "claro" ? "light" : "dark",
        locale: "es-CO",
        timezoneId: "America/Bogota",
        // Sin animaciones ni caret parpadeante: capturas reproducibles entre corridas.
        reducedMotion: "reduce",
      });
      const page = await contexto.newPage();
      await page.goto(`${opciones.baseUrl}${ruta}`, { waitUntil: "load" });
      await esperarFuentesYReposo(page);
      const archivo = path.join(opciones.salida, "capturas", nombreCaptura(nombreRuta, vista.ancho, tema));
      await page.screenshot({ path: archivo, fullPage: true, animations: "disabled", caret: "hide" });
      await contexto.close();
    }
  }
}

async function medirPeso(browser: Browser, opciones: Opciones, ruta: string): Promise<PesoRuta> {
  const contexto = await browser.newContext({
    viewport: { width: VISTA_PESO.ancho, height: VISTA_PESO.alto },
    locale: "es-CO",
    reducedMotion: "reduce",
    // Caché vacía en cada medición: la primera visita es el peor caso y el que importa en 2G/3G.
    serviceWorkers: "block",
  });
  const page = await contexto.newPage();
  const recursos: RecursoMedido[] = [];
  const pendientes: Promise<void>[] = [];

  page.on("response", (respuesta) => {
    pendientes.push(
      (async () => {
        try {
          const url = respuesta.url();
          if (!url.startsWith(opciones.baseUrl)) return; // solo lo propio: terceros se reportan aparte si aparecen
          const cuerpo = await respuesta.body();
          const categoria = clasificarRecurso(url, respuesta.headers()["content-type"] ?? "");
          recursos.push({
            url: new URL(url).pathname,
            categoria,
            bytesCrudos: cuerpo.length,
            bytesGzip: gzipSync(cuerpo, { level: 9 }).length,
          });
        } catch {
          // Respuestas sin cuerpo (redirecciones, 204) no cuentan para el peso.
        }
      })(),
    );
  });

  await page.addInitScript(() => {
    const w = window as unknown as { __lcp: number | null; __cls: number };
    w.__lcp = null;
    w.__cls = 0;
    new PerformanceObserver((lista) => {
      const ultimo = lista.getEntries().at(-1);
      if (ultimo) w.__lcp = Math.round(ultimo.startTime);
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((lista) => {
      for (const e of lista.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
        if (!e.hadRecentInput) w.__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(`${opciones.baseUrl}${ruta}`, { waitUntil: "load" });
  await esperarFuentesYReposo(page);
  await Promise.all(pendientes);
  const metricas = await page.evaluate(() => {
    const w = window as unknown as { __lcp: number | null; __cls: number };
    return { lcp: w.__lcp, cls: Number(w.__cls.toFixed(4)) };
  });
  await contexto.close();
  return resumirPeso(ruta, recursos, metricas.lcp, metricas.cls);
}

function correrLighthouse(opciones: Opciones, chromePath: string, ruta: string): ResumenLighthouse {
  const bin = process.env.LIGHTHOUSE_BIN ?? "lighthouse";
  const carpeta = mkdtempSync(path.join(tmpdir(), "puente-lh-"));
  const salida = path.join(carpeta, "informe.json");
  try {
    const r = spawnSync(
      bin,
      [
        `${opciones.baseUrl}${ruta}`,
        "--output=json",
        `--output-path=${salida}`,
        "--only-categories=performance,accessibility,best-practices,seo",
        "--chrome-flags=--headless=new --no-sandbox",
        "--quiet",
      ],
      // shell: en Windows `lighthouse` es un .cmd. CHROME_PATH evita que Lighthouse busque Chrome.
      { encoding: "utf8", shell: true, env: { ...process.env, CHROME_PATH: chromePath } },
    );
    if (r.status !== 0) throw new Error(`Lighthouse falló en ${ruta}: ${r.stderr || r.stdout}`);
    return resumirLighthouse(JSON.parse(readFileSync(salida, "utf8")));
  } finally {
    rmSync(carpeta, { recursive: true, force: true });
  }
}

async function main(): Promise<void> {
  const opciones = leerOpciones(process.argv.slice(2));
  mkdirSync(path.join(opciones.salida, "capturas"), { recursive: true });

  const browser = await chromium.launch(opciones.chromium ? { executablePath: opciones.chromium } : {});
  const pesos: PesoRuta[] = [];
  try {
    for (const { ruta, nombre } of RUTAS_BASELINE) {
      console.log(`Capturas ${ruta}`);
      await capturarRuta(browser, opciones, ruta, nombre);
      console.log(`Peso ${ruta}`);
      pesos.push(await medirPeso(browser, opciones, ruta));
    }
  } finally {
    await browser.close();
  }

  writeFileSync(path.join(opciones.salida, "peso.json"), JSON.stringify(pesos, null, 2) + "\n");
  writeFileSync(path.join(opciones.salida, "peso.md"), tablaPeso(pesos) + "\n");

  if (opciones.lighthouse) {
    const chromePath = opciones.chromium ?? chromium.executablePath();
    const filas: { ruta: string; corridas: ResumenLighthouse[]; mediana: ResumenLighthouse }[] = [];
    for (const { ruta } of RUTAS_BASELINE) {
      const corridas: ResumenLighthouse[] = [];
      for (let i = 1; i <= opciones.corridasLighthouse; i++) {
        console.log(`Lighthouse ${ruta} (${i}/${opciones.corridasLighthouse})`);
        corridas.push(correrLighthouse(opciones, chromePath, ruta));
      }
      filas.push({ ruta, corridas, mediana: medianaLighthouse(corridas) });
    }
    writeFileSync(path.join(opciones.salida, "lighthouse.json"), JSON.stringify(filas, null, 2) + "\n");
    writeFileSync(path.join(opciones.salida, "lighthouse.md"), tablaLighthouse(filas) + "\n");
  }
  console.log(`Listo: ${opciones.salida}`);
}

// Solo se ejecuta como CLI: importar el módulo (p. ej. desde un test) no lanza el navegador.
const esEjecucionDirecta = process.argv[1] !== undefined && path.resolve(process.argv[1]) === path.resolve(__filename);
if (esEjecucionDirecta) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
