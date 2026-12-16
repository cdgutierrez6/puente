/**
 * Datos que viajan de A2 (ubicación) a A4 (letra grande) SIN pasar por el servidor ni guardarse.
 *
 * PORQUÉ el fragmento (`#...`) de la dirección: el navegador nunca lo envía en la petición, así
 * que la ubicación no llega a los registros del servidor ni a ningún tercero. Una cadena de
 * consulta (`?...`) sí llegaría. No se usa ningún almacenamiento del navegador: /sos promete no guardar nada.
 *
 * Todo lo que se lee del fragmento se valida: es entrada de quien tenga el teléfono en la mano.
 */
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS } from "@/content/atrapado/chips";
import { ALFABETO_PLUS_CODE } from "@/lib/pluscode";

export interface DatosDictado {
  plusCode?: string;
  radioM?: number;
  /** Milisegundos desde 1970 de la lectura de ubicación. */
  leidoEn?: number;
  referencia?: string;
  personas?: string;
  heridos?: string;
  peligros?: string[];
  telefono?: string;
}

const PATRON_PLUS_CODE = new RegExp(`^[${ALFABETO_PLUS_CODE}]{8}\\+[${ALFABETO_PLUS_CODE}]{2,3}$`);
const MAX_REFERENCIA = 120;
const MAX_TELEFONO = 15;
const MAX_RADIO_M = 9999;
const AHORA_MINIMO = Date.UTC(2020, 0, 1);

const ids = (chips: readonly { id: string }[]) => chips.map((c) => c.id);

export function limpiarTelefono(t: string): string {
  return t.replace(/[^\d+]/g, "").slice(0, MAX_TELEFONO);
}

export function codificarFragmento(d: DatosDictado): string {
  const p = new URLSearchParams();
  if (d.plusCode) p.set("c", d.plusCode);
  if (d.radioM !== undefined) p.set("r", String(Math.round(d.radioM)));
  if (d.leidoEn !== undefined) p.set("t", String(Math.round(d.leidoEn)));
  if (d.referencia) p.set("d", d.referencia.slice(0, MAX_REFERENCIA));
  if (d.personas) p.set("n", d.personas);
  if (d.heridos) p.set("h", d.heridos);
  if (d.peligros?.length) p.set("g", d.peligros.join(","));
  if (d.telefono) p.set("w", limpiarTelefono(d.telefono));
  const texto = p.toString();
  return texto ? `#${texto}` : "";
}

/** Lee y VALIDA un fragmento (con o sin `#`). Lo que no pasa la validación se descarta, sin error. */
export function leerFragmento(fragmento: string): DatosDictado {
  const p = new URLSearchParams(fragmento.replace(/^#/, ""));
  const salida: DatosDictado = {};

  const c = (p.get("c") ?? "").toUpperCase();
  if (PATRON_PLUS_CODE.test(c)) salida.plusCode = c;

  const r = Number(p.get("r"));
  if (p.get("r") !== null && Number.isInteger(r) && r >= 0 && r <= MAX_RADIO_M) salida.radioM = r;

  const t = Number(p.get("t"));
  if (p.get("t") !== null && Number.isInteger(t) && t >= AHORA_MINIMO && t <= Date.UTC(2100, 0, 1)) salida.leidoEn = t;

  const d = (p.get("d") ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_REFERENCIA);
  if (d) salida.referencia = d;

  const n = p.get("n");
  if (n && ids(CHIPS_PERSONAS).includes(n)) salida.personas = n;
  const h = p.get("h");
  if (h && ids(CHIPS_HERIDOS).includes(h)) salida.heridos = h;

  const g = (p.get("g") ?? "").split(",").filter((x) => ids(CHIPS_PELIGROS).includes(x));
  if (g.length) salida.peligros = [...new Set(g)];

  const w = limpiarTelefono(p.get("w") ?? "");
  if (w) salida.telefono = w;
  return salida;
}

export const hayUbicacionOReferencia = (d: DatosDictado) => d.plusCode !== undefined || d.referencia !== undefined;
