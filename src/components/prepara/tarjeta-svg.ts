/**
 * Genera la imagen de la tarjeta (`public/tarjeta-atrapado.svg`) a partir de `TarjetaAtrapado`.
 *
 * Es una función pura: mismo dato, mismo SVG. El archivo publicado NO se edita a mano; el test
 * `tarjeta.test.ts` lo compara con esta salida y rompe el build si se desvían. Para regenerarlo tras
 * cambiar el contenido: `npx vitest run src/components/prepara -u`.
 *
 * Decisiones de legibilidad (baja visión, pantalla bloqueada): fondo claro, texto casi negro, cuerpo
 * grande, una idea por línea. El rojo se usa SOLO en la franja del número de emergencia.
 * El SVG lleva <title> y <desc> y texto real (no trazos): lo leen los lectores de pantalla y se puede
 * agrandar sin perder nitidez.
 */
import type { TarjetaAtrapado } from "./datos-tarjeta";

const ANCHO = 1080;
const MARGEN = 72;
const COLOR_TEXTO = "#111111";
const COLOR_SUAVE = "#444444";
const COLOR_EMERGENCIA = "#b42318";
const FUENTE = "Arial, Helvetica, sans-serif";

const TAMANO_ENCABEZADO = 56;
const TAMANO_LINEA = 52;
const TAMANO_PEQUENO = 34;
/** Caracteres por renglón, calculados con holgura (Arial promedia ~0,55 em por carácter, ~0,6 en negrita; el ancho útil es 936 px, 840 junto al número). */
const MAX_CARACTERES = { encabezado: 26, linea: 27, pequeno: 46 } as const;

export const TITULO_SVG = "Tarjeta para cuando estás atrapado o atrapada";

/** Parte un texto en renglones sin cortar palabras. */
export function envolverTexto(texto: string, maxCaracteres: number): string[] {
  const renglones: string[] = [];
  let actual = "";
  for (const palabra of texto.trim().split(/\s+/)) {
    const candidato = actual ? `${actual} ${palabra}` : palabra;
    if (candidato.length > maxCaracteres && actual) {
      renglones.push(actual);
      actual = palabra;
    } else {
      actual = candidato;
    }
  }
  if (actual) renglones.push(actual);
  return renglones;
}

export const escaparXml = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

interface Bloque {
  svg: string;
  alto: number;
}

function textoEnRenglones(renglones: string[], x: number, y: number, tamano: number, color: string, peso = "normal"): Bloque {
  const interlineado = Math.round(tamano * 1.3);
  const tspans = renglones
    .map((r, i) => `<tspan x="${x}" y="${y + i * interlineado}">${escaparXml(r)}</tspan>`)
    .join("");
  return {
    svg: `<text font-family="${FUENTE}" font-size="${tamano}" font-weight="${peso}" fill="${color}">${tspans}</text>`,
    alto: renglones.length * interlineado,
  };
}

export function tarjetaComoSvg(t: TarjetaAtrapado): string {
  const partes: string[] = [];

  // 1. Franja del número local: lo primero que se lee.
  const enc = envolverTexto(t.encabezado, MAX_CARACTERES.encabezado);
  const altoFranja = enc.length * Math.round(TAMANO_ENCABEZADO * 1.3) + 64;
  const textoFranja = textoEnRenglones(enc, MARGEN, 40 + TAMANO_ENCABEZADO, TAMANO_ENCABEZADO, "#ffffff", "bold");
  partes.push(`<rect x="0" y="0" width="${ANCHO}" height="${altoFranja}" fill="${COLOR_EMERGENCIA}"/>`, textoFranja.svg);
  let y = altoFranja + 72;

  // 2. Las líneas numeradas. El número va dentro de un círculo: no depende del color.
  t.lineas.forEach((linea, i) => {
    const renglones = envolverTexto(linea, MAX_CARACTERES.linea);
    const bloque = textoEnRenglones(renglones, MARGEN + 96, y + TAMANO_LINEA - 8, TAMANO_LINEA, COLOR_TEXTO);
    partes.push(
      `<circle cx="${MARGEN + 32}" cy="${y + 20}" r="32" fill="${COLOR_TEXTO}"/>`,
      `<text x="${MARGEN + 32}" y="${y + 38}" text-anchor="middle" font-family="${FUENTE}" font-size="46" font-weight="bold" fill="#ffffff">${i + 1}</text>`,
      bloque.svg,
    );
    y += Math.max(bloque.alto, 64) + 40;
  });

  // 3. Rótulo, fuente y pie: pequeños pero legibles.
  partes.push(`<line x1="${MARGEN}" y1="${y}" x2="${ANCHO - MARGEN}" y2="${y}" stroke="${COLOR_SUAVE}" stroke-width="2"/>`);
  y += 30;
  const fuente = t.fuentes.length ? `Fuente: ${t.fuentes.map((f) => f.entidad).join(", ")}.` : "";
  for (const texto of [t.rotulo, fuente, t.pie].filter(Boolean)) {
    const b = textoEnRenglones(envolverTexto(texto, MAX_CARACTERES.pequeno), MARGEN, y + TAMANO_PEQUENO, TAMANO_PEQUENO, COLOR_SUAVE);
    partes.push(b.svg);
    y += b.alto + 24;
  }

  const alto = y + 24;
  const descripcion = [t.encabezado, ...t.lineas.map((l, i) => `${i + 1}. ${l}`), t.rotulo, t.pie].join(" ");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ANCHO} ${alto}" width="${ANCHO}" height="${alto}" role="img" aria-labelledby="titulo descripcion">`,
    `<title id="titulo">${escaparXml(TITULO_SVG)}</title>`,
    `<desc id="descripcion">${escaparXml(descripcion)}</desc>`,
    `<rect width="${ANCHO}" height="${alto}" fill="#ffffff"/>`,
    ...partes,
    `</svg>`,
    "",
  ].join("\n");
}
