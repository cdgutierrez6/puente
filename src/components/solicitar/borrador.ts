import { CLAVE_BORRADOR } from "@/lib/almacen-seguimiento";
import { MAX_TEXTO } from "./constantes";

/**
 * Borrador del formulario en localStorage: si la señal se cae, la pestaña se recarga o el
 * navegador la descarta por memoria, la persona NO pierde lo que ya escribió.
 *
 * Solo se guardan el texto, el municipio y para quién es la ayuda. Nombre y teléfono NO se
 * guardan a propósito: son datos personales y el dispositivo puede ser compartido o prestado;
 * volver a escribirlos cuesta segundos, filtrarlos cuesta una denuncia. El borrador caduca (TTL)
 * por la misma razón. Toda lectura es defensiva: lo que hay en localStorage lo controla el
 * navegador/otra versión del código, nunca se asume bien formado.
 */

// La clave vive en lib/almacen-seguimiento (la comparte "borrar mi caso"); se reexporta para no mover a sus importadores.
export { CLAVE_BORRADOR };

/** 24 h: cubre "lo escribí anoche y se cortó la luz" sin dejar texto sensible para siempre. */
export const TTL_BORRADOR_MS = 24 * 60 * 60 * 1000;

const VERSION = 1;

export type ViaBorrador = "AUTO_REPORTE" | "TERCERO";

export interface MunicipioBorrador {
  codDane: string;
  /** Etiqueta tal como se mostró ("Pereira — Risaralda"): permite restaurar sin esperar la lista. */
  etiqueta: string;
}

export interface Borrador {
  texto: string;
  municipio: MunicipioBorrador | null;
  via: ViaBorrador;
}

/** Subconjunto de Storage que usamos: facilita probar con un doble en memoria. */
export type AlmacenBorrador = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** localStorage puede lanzar al ACCEDER a la propiedad (modo privado, cookies bloqueadas). */
export function almacenDelNavegador(): AlmacenBorrador | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function esMunicipio(v: unknown): v is MunicipioBorrador {
  if (typeof v !== "object" || v === null) return false;
  const m = v as Record<string, unknown>;
  return typeof m.codDane === "string" && /^\d{5}$/.test(m.codDane) && typeof m.etiqueta === "string";
}

/** Un borrador sin nada escrito no vale la pena restaurarlo ni avisar de él. */
export function borradorEstaVacio(b: Borrador): boolean {
  return b.texto.trim() === "" && b.municipio === null;
}

export function guardarBorrador(almacen: AlmacenBorrador | null, b: Borrador, ahora = Date.now()): void {
  if (!almacen) return;
  try {
    if (borradorEstaVacio(b)) {
      almacen.removeItem(CLAVE_BORRADOR);
      return;
    }
    almacen.setItem(
      CLAVE_BORRADOR,
      JSON.stringify({ v: VERSION, guardadoEn: ahora, texto: b.texto, municipio: b.municipio, via: b.via }),
    );
  } catch {
    /* cuota llena o almacenamiento bloqueado: el borrador es una comodidad, no un requisito */
  }
}

export function cargarBorrador(almacen: AlmacenBorrador | null, ahora = Date.now()): Borrador | null {
  if (!almacen) return null;
  try {
    const crudo = almacen.getItem(CLAVE_BORRADOR);
    if (!crudo) return null;
    const j: unknown = JSON.parse(crudo);
    if (typeof j !== "object" || j === null) return null;
    const o = j as Record<string, unknown>;
    if (o.v !== VERSION || typeof o.guardadoEn !== "number" || typeof o.texto !== "string") return null;
    if (ahora - o.guardadoEn > TTL_BORRADOR_MS || o.guardadoEn > ahora + 60_000) {
      almacen.removeItem(CLAVE_BORRADOR);
      return null;
    }
    const borrador: Borrador = {
      texto: o.texto.slice(0, MAX_TEXTO),
      municipio: esMunicipio(o.municipio) ? o.municipio : null,
      via: o.via === "TERCERO" ? "TERCERO" : "AUTO_REPORTE",
    };
    return borradorEstaVacio(borrador) ? null : borrador;
  } catch {
    return null;
  }
}

export function borrarBorrador(almacen: AlmacenBorrador | null): void {
  try {
    almacen?.removeItem(CLAVE_BORRADOR);
  } catch {
    /* nada que hacer */
  }
}
