/**
 * Utilidades de los invariantes de diseño (T1.4). Funciones PURAS y sin dependencias: cada
 * invariante se prueba dos veces, contra el código real (debe pasar) y contra un ejemplo
 * deliberadamente roto (debe fallar). Un invariante que no sabe fallar no protege nada.
 */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

export const RAIZ = resolve(__dirname, "../../..");
export const SRC = join(RAIZ, "src");

/* ------------------------------------------------------------------------------------------
 * Archivos
 * ---------------------------------------------------------------------------------------- */

/** Todos los .ts/.tsx bajo `carpeta` (o el archivo, si es uno; ruta desde la raíz del repo), sin tests. Vacío si no existe. */
export function archivosFuente(carpeta: string): string[] {
  const base = join(RAIZ, carpeta);
  if (!existsSync(base)) return [];
  if (statSync(base).isFile()) return [base];
  const salida: string[] = [];
  const recorrer = (dir: string) => {
    for (const nombre of readdirSync(dir)) {
      const ruta = join(dir, nombre);
      if (statSync(ruta).isDirectory()) {
        if (nombre === "__tests__" || nombre === "node_modules") continue;
        recorrer(ruta);
      } else if (/\.(ts|tsx)$/.test(nombre) && !/\.test\.tsx?$/.test(nombre)) {
        salida.push(ruta);
      }
    }
  };
  recorrer(base);
  return salida.sort();
}

export const leer = (ruta: string) => readFileSync(ruta, "utf8");
export const relativa = (ruta: string) => relative(RAIZ, ruta).split("\\").join("/");

/* ------------------------------------------------------------------------------------------
 * Texto visible (aproximación honesta: JSX + literales de cadena, sin comentarios)
 * ---------------------------------------------------------------------------------------- */

/** Quita comentarios. Respeta `//` dentro de cadenas simples como "https://..." (exige espacio o inicio antes). */
export function sinComentarios(codigo: string): string {
  return codigo.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[\s;{}(),])\/\/.*$/gm, "$1");
}

/**
 * Textos que una persona puede LEER en un archivo: texto JSX y literales de cadena que parecen
 * lenguaje (tienen un espacio o letras con tilde/ñ). Descarta imports y literales que parecen
 * identificadores, rutas o clases CSS, para no dar falsos positivos con "token" como nombre de
 * parámetro. Es heurístico: lo que se le escape lo cubre la revisión humana; lo que atrapa, es real.
 */
export function textosVisibles(codigo: string): string[] {
  const limpio = sinComentarios(codigo).replace(/^\s*(import|export)\s[^;]*?from\s+["'][^"']+["'];?/gm, "");
  const textos: string[] = [];
  for (const m of limpio.matchAll(/>([^<>{}=]*[\p{L}][^<>{}]*)</gu)) textos.push(m[1]);
  for (const m of limpio.matchAll(/(["'`])((?:\\.|(?!\1)[^\\\n])*)\1/g)) {
    const s = m[2].replace(/\$\{[^}]*\}/g, "");
    const pareceLenguaje = /\s/.test(s) || /[áéíóúñÁÉÍÓÚÑ¿¡]/.test(s);
    const pareceCodigo = /^[\w./:@#\-[\]()%,]+$/.test(s) || /^(\.|\/|@\/|https?:)/.test(s) || /\b(?:px|rem|flex|grid|bg-|text-|border-|min-h|w-\[)/.test(s);
    if (pareceLenguaje && !pareceCodigo) textos.push(s);
  }
  return textos.map((t) => t.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------------------------------
 * Emojis
 * ---------------------------------------------------------------------------------------- */

/**
 * Emojis y pictogramas. Las superficies de ayuda usan iconos SVG propios (informe 10 6.4):
 * un emoji se pinta distinto en cada sistema y no se puede teñir ni dar nombre accesible.
 * Excluye (c), (r) y TM, que Unicode marca como pictográficos pero son tipografía normal.
 */
const EMOJI = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u;
const TIPOGRAFICOS = new Set(["\u00A9", "\u00AE", "\u2122"]);

export function encontrarEmojis(texto: string): string[] {
  const hallados = [...texto].filter((car) => EMOJI.test(car) && !TIPOGRAFICOS.has(car));
  return [...new Set(hallados)];
}

/* ------------------------------------------------------------------------------------------
 * Patrocinio
 * ---------------------------------------------------------------------------------------- */

/** Términos de captación de fondos o marca comercial. Nada de esto puede rodear un SOS. */
export const TERMINOS_PATROCINIO: readonly RegExp[] = [
  /patrocin/i,
  /sponsor/i,
  // Captación de DINERO para Puente. "Donar mantas" o "llevar ayuda" (FAQ de voluntariado) es otra cosa.
  /\bdon(a|ar) (hoy|ahora|dinero|a puente)\b/i,
  /\bdonaci[oó]n(es)? (econ[oó]micas?|monetarias?|a puente)\b/i,
  /ap[oó]yan?os/i,
  /apoya (a )?puente/i,
  /github\.com\/sponsors/i,
  /\bempresas? aliadas?\b/i,
];

export function encontrarPatrocinio(texto: string): string[] {
  return TERMINOS_PATROCINIO.filter((r) => r.test(texto)).map((r) => r.source);
}

/**
 * Archivos que se cargan al pintar una ruta: la propia página y todo lo que importa dentro de
 * `src` (alias `@/` o relativo), de forma transitiva. Es la superficie REAL de la pantalla; mirar
 * solo page.tsx dejaría pasar un patrocinador metido en un componente.
 */
export function archivosQueCargaLaRuta(archivoPagina: string): string[] {
  const vistos = new Set<string>();
  const pendientes = [archivoPagina];
  while (pendientes.length) {
    const actual = pendientes.pop()!;
    if (vistos.has(actual) || !existsSync(actual)) continue;
    vistos.add(actual);
    for (const m of sinComentarios(leer(actual)).matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const destino = resolverImport(actual, m[1]);
      if (destino) pendientes.push(destino);
    }
  }
  return [...vistos].sort();
}

function resolverImport(desde: string, especificador: string): string | null {
  const base = especificador.startsWith("@/")
    ? join(SRC, especificador.slice(2))
    : especificador.startsWith(".")
      ? resolve(dirname(desde), especificador)
      : null;
  if (!base) return null;
  for (const candidato of [base + ".ts", base + ".tsx", join(base, "index.ts"), join(base, "index.tsx"), base]) {
    if (existsSync(candidato) && statSync(candidato).isFile()) return candidato;
  }
  return null;
}

/* ------------------------------------------------------------------------------------------
 * Color y contraste (WCAG 2.x)
 * ---------------------------------------------------------------------------------------- */

export function hexARgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Color no soportado: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

export function luminancia(hex: string): number {
  const [r, g, b] = hexARgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

/** Matiz HSL en grados (0-360). Sirve para saber si un color "es rojo" sin depender de su nombre. */
export function matiz(hex: string): number {
  const [r, g, b] = hexARgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return 0;
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

export const esRojo = (hex: string) => {
  // Un gris o el blanco/negro no tienen matiz (matiz() devuelve 0): no son rojo.
  const [r, g, b] = hexARgb(hex);
  if (r === g && g === b) return false;
  const h = matiz(hex);
  return h <= 15 || h >= 345;
};

/* ------------------------------------------------------------------------------------------
 * globals.css
 * ---------------------------------------------------------------------------------------- */

export type Tokens = Record<string, string>;

/** Declaraciones `--color-x: #hex;` de un bloque de CSS. */
export function tokensDeBloque(bloque: string): Tokens {
  const t: Tokens = {};
  for (const m of bloque.matchAll(/(--color-[\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) t[m[1]] = m[2].toLowerCase();
  return t;
}

/** Cuerpo (entre llaves, balanceadas) del primer bloque cuyo encabezado contiene `encabezado`. */
export function cuerpoDeBloque(css: string, encabezado: string): string {
  const ini = css.indexOf(encabezado);
  if (ini < 0) throw new Error(`No existe el bloque CSS: ${encabezado}`);
  let i = css.indexOf("{", ini);
  const desde = i + 1;
  for (let nivel = 0; i < css.length; i++) {
    if (css[i] === "{") nivel++;
    else if (css[i] === "}" && --nivel === 0) return css.slice(desde, i);
  }
  throw new Error(`Bloque sin cerrar: ${encabezado}`);
}

/* ------------------------------------------------------------------------------------------
 * Rojo solo en emergencia
 * ---------------------------------------------------------------------------------------- */

/** Rojo "de paleta" de Tailwind o el token de marca v1 (que es rojo): prohibidos en componentes v2. */
const PALETA_ROJA = /\b(?:bg|text|border|ring|outline|fill|stroke|from|via|to|divide|decoration|shadow)-(?:red|rose|marca)(?:-[\w/]+)?\b/;
/** Un hex que es el FALLBACK del token de emergencia (`var(--color-emergencia...,#b42318)`) es legítimo. */
const FALLBACK_EMERGENCIA = /var\(\s*--color-emergencia[\w-]*\s*,\s*#[0-9a-fA-F]{6}\s*\)/g;
const TOKEN_EMERGENCIA = /--color-emergencia|\b(?:bg|text|border|ring|outline|fill|stroke)-emergencia|["']emergencia["']/;

/**
 * Audita un archivo de componente v2. `puedeUsarEmergencia` = el archivo es una superficie de
 * "riesgo para la vida" o de error crítico. Devuelve las violaciones (vacío = limpio).
 */
export function auditarRojo(nombre: string, codigo: string, puedeUsarEmergencia: boolean): string[] {
  const limpio = sinComentarios(codigo);
  const sinFallbacks = limpio.replace(FALLBACK_EMERGENCIA, "");
  const violaciones: string[] = [];
  const paleta = sinFallbacks.match(PALETA_ROJA);
  if (paleta) violaciones.push(`${nombre}: usa rojo de paleta/marca v1 («${paleta[0]}»); el rojo es solo el token emergencia`);
  for (const m of sinFallbacks.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
    if (esRojo(m[0])) violaciones.push(`${nombre}: hex rojo suelto ${m[0]} fuera del token emergencia`);
  }
  if (!puedeUsarEmergencia && TOKEN_EMERGENCIA.test(limpio)) {
    violaciones.push(`${nombre}: usa el token emergencia sin ser una superficie de emergencia/error`);
  }
  return violaciones;
}

/* ------------------------------------------------------------------------------------------
 * Pares de contraste
 * ---------------------------------------------------------------------------------------- */

export interface ParContraste {
  readonly texto: string;
  readonly fondo: string;
  /** 4.5 = texto normal (AA); 3 = componentes de interfaz y texto grande (WCAG 1.4.11). */
  readonly minimo: 3 | 4.5 | 7;
}

/** Devuelve los pares que no alcanzan su mínimo (con la razón medida). Falla en voz alta si falta un token. */
export function evaluarPares(tokens: Tokens, pares: readonly ParContraste[]): string[] {
  return pares.flatMap((p) => {
    const [t, f] = [tokens[p.texto], tokens[p.fondo]];
    if (!t || !f) throw new Error(`Falta el token ${!t ? p.texto : p.fondo}`);
    const medido = contraste(t, f);
    return medido >= p.minimo ? [] : [`${p.texto} (${t}) sobre ${p.fondo} (${f}): ${medido.toFixed(2)}:1 < ${p.minimo}:1`];
  });
}
