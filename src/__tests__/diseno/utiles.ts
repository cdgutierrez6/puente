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

/** Convierte hsl() a RGB (0-255). Fórmula estándar CSS; h en grados, s y l en 0-1. */
function hslARgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [number, number, number];
}

/**
 * Lee un color CSS en cualquiera de las formas que alguien podría escribir: #rgb, #rgba, #rrggbb, #rrggbbaa,
 * rgb()/rgba() y hsl()/hsla() (con comas o espacios). Devuelve null si no es un color que
 * sepamos leer: el llamador decide si eso es un error.
 */
export function colorARgb(valor: string): [number, number, number] | null {
  const v = valor.trim().toLowerCase();
  // #rgb, #rgba, #rrggbb y #rrggbbaa: la transparencia no cambia el matiz, se descarta.
  const hex = v.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) {
    const digitos = hex[1].length <= 4 ? [...hex[1]].map((c) => c + c).join("") : hex[1];
    return hexARgb(`#${digitos.slice(0, 6)}`);
  }
  const num = String.raw`(-?\d+(?:\.\d+)?)`;
  // rgb() admite cada canal como 0-255 o como porcentaje ("rgb(100%, 0%, 0%)" es rojo puro).
  const canal = String.raw`${num}(%?)`;
  const rgb = v.match(new RegExp(String.raw`^rgba?\(\s*${canal}\s*[, ]\s*${canal}\s*[, ]\s*${canal}\s*(?:[,/]\s*[\d.%]+\s*)?\)$`));
  if (rgb) {
    const canales = [0, 1, 2].map((i) => {
      const valor = Number(rgb[1 + i * 2]);
      return Math.min(255, Math.max(0, Math.round(rgb[2 + i * 2] ? valor * 2.55 : valor)));
    });
    return canales as [number, number, number];
  }
  const hsl = v.match(new RegExp(String.raw`^hsla?\(\s*${num}(?:deg)?\s*[, ]\s*${num}%\s*[, ]\s*${num}%\s*(?:[,/]\s*[\d.%]+\s*)?\)$`));
  if (hsl) return hslARgb(((Number(hsl[1]) % 360) + 360) % 360, Number(hsl[2]) / 100, Number(hsl[3]) / 100);
  return null;
}

/**
 * Croma mínimo (0-1) para llamar "rojo" a un color. Sin él, un blanco cálido como #fff5f5 o un
 * gris casi neutro como #2b1f1f (matiz 0 pero imperceptibles) darían falso positivo y obligarían
 * a esquivar el invariante. Por debajo de 0.15 el color se percibe neutro.
 */
const CROMA_MINIMO_ROJO = 0.15;

/**
 * ¿Es un tono rojo? Acepta los formatos de colorARgb. Un color es rojo si su matiz está en
 * [345°, 15°] Y tiene color de verdad (croma suficiente): los grises, el blanco, el negro y los
 * blancos cálidos NO son rojo. Un color que no sabemos leer lanza error (mejor romper el test
 * que dejar pasar un rojo escrito de una forma nueva).
 */
export const esRojo = (color: string) => {
  const rgb = colorARgb(color);
  if (!rgb) throw new Error(`Color no soportado: ${color}`);
  const croma = (Math.max(...rgb) - Math.min(...rgb)) / 255;
  if (croma < CROMA_MINIMO_ROJO) return false;
  const h = matiz(`#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`);
  return h <= 15 || h >= 345;
};

/**
 * Formatos de color que este detector NO sabe medir (espacios perceptuales y color()). Si el
 * código los usa, auditarRojo FALLA: ignorarlos en silencio dejaría pasar un rojo en `oklch`.
 * Quien los necesite debe añadir su lectura a colorARgb, con test.
 */
export const COLORES_NO_LEIBLES =
  /(?<![\w.$-])(?:oklch|oklab|lch|lab|hwb|color-mix|device-cmyk)\(|(?<![\w.$-])color\(\s*(?:from|srgb|srgb-linear|display-p3|a98-rgb|prophoto-rgb|rec2020|xyz|xyz-d50|xyz-d65)\b/gi;

/** Nombres CSS de color cuyo matiz cae en la zona roja. Un nombre de esta lista NUNCA es decoración. */
const NOMBRES_ROJOS = "red|darkred|crimson|firebrick|indianred|tomato|maroon|brown|salmon|darksalmon|lightcoral|rosybrown|lightpink|pink|mistyrose";
/** Un nombre de color usado como VALOR de una propiedad de color (CSS en cadena, objeto de estilo o atributo SVG). */
export const NOMBRE_ROJO_COMO_VALOR = new RegExp(
  String.raw`(?:\b(?:color|background|background-color|backgroundColor|border|border-color|borderColor|outline|outline-color|fill|stroke|stop-color|stopColor|flood-color|text-decoration-color)\s*[:=]\s*\{?\s*["'\`]?\s*(?:[\w-]+\s+)*)(${NOMBRES_ROJOS})(?![\w-])`,
  "i",
);

/** Colores literales dentro de un código: #rgb, #rrggbb, rgb()/rgba() y hsl()/hsla(). */
export const COLORES_LITERALES = /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b|\b(?:rgba?|hsla?)\([^)]*\)/g;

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
 * "riesgo para la vida" o de error crítico. `literalesPermitidos` = hex exactos que ese archivo
 * puede llevar sueltos porque no puede leer variables CSS (p. ej. un SVG exportado como imagen);
 * el llamador justifica cada uno y otro test los ata al token real. Devuelve las violaciones
 * (vacío = limpio). Un color que no sabe leer es una violación, no se ignora.
 */
export function auditarRojo(
  nombre: string,
  codigo: string,
  puedeUsarEmergencia: boolean,
  literalesPermitidos: readonly string[] = [],
): string[] {
  const limpio = sinComentarios(codigo);
  const sinFallbacks = limpio.replace(FALLBACK_EMERGENCIA, "");
  const permitidos = new Set(literalesPermitidos.map((h) => h.toLowerCase()));
  const violaciones: string[] = [];
  const paleta = sinFallbacks.match(PALETA_ROJA);
  if (paleta) violaciones.push(`${nombre}: usa rojo de paleta/marca v1 («${paleta[0]}»); el rojo es solo el token emergencia`);
  for (const m of sinFallbacks.matchAll(COLORES_LITERALES)) {
    if (permitidos.has(m[0].toLowerCase())) continue;
    if (!colorARgb(m[0])) {
      violaciones.push(`${nombre}: color ${m[0]} con un formato que el detector no sabe leer; no se puede garantizar que no sea rojo`);
    } else if (esRojo(m[0])) {
      violaciones.push(`${nombre}: color rojo suelto ${m[0]} fuera del token emergencia`);
    }
  }
  for (const m of sinFallbacks.matchAll(COLORES_NO_LEIBLES)) {
    violaciones.push(`${nombre}: color en formato no soportado por el detector («${m[0]}…»); no se puede garantizar que no sea rojo`);
  }
  const nombreRojo = sinFallbacks.match(NOMBRE_ROJO_COMO_VALOR);
  if (nombreRojo) violaciones.push(`${nombre}: color rojo por nombre («${nombreRojo[1]}») fuera del token emergencia`);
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
