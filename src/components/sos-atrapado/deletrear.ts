/**
 * Deletreo en español de un Plus Code, para dictarlo por teléfono (A4).
 *
 * El alfabeto del código (`ALFABETO_PLUS_CODE`) no tiene vocales ni 0/1, así que cada símbolo se
 * dice con su nombre de letra o su número. NO VERIFICADO: la línea de emergencias no publica un
 * alfabeto oficial; esto es una ayuda de Puente y la pantalla lo dice.
 */
import { ALFABETO_PLUS_CODE } from "@/lib/pluscode";

const NOMBRE_SIMBOLO: Readonly<Record<string, string>> = {
  "2": "dos",
  "3": "tres",
  "4": "cuatro",
  "5": "cinco",
  "6": "seis",
  "7": "siete",
  "8": "ocho",
  "9": "nueve",
  C: "ce",
  F: "efe",
  G: "ge",
  H: "hache",
  J: "jota",
  M: "eme",
  P: "pe",
  Q: "cu",
  R: "erre",
  V: "uve",
  W: "uve doble",
  X: "equis",
  "+": "más",
};

/** "8FVC9G8F+6X" -> "ocho, efe, uve, ce, ..., más, seis, equis". Símbolo desconocido: se omite. */
export function deletrearPlusCode(codigo: string): string {
  return [...codigo.toUpperCase()]
    .map((c) => NOMBRE_SIMBOLO[c])
    .filter((n): n is string => n !== undefined)
    .join(", ");
}

/** Todo símbolo del alfabeto tiene nombre: un test lo comprueba para que el deletreo no pierda letras. */
export const SIMBOLOS_SIN_NOMBRE = [...ALFABETO_PLUS_CODE].filter((c) => !(c in NOMBRE_SIMBOLO));
