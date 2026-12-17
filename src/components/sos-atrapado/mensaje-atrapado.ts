/**
 * Arma el mensaje de texto de A2 a partir de lo que la persona dio. Pura y sin React: la UI no
 * decide nada del texto. El recorte a 160 caracteres y a GSM-7 lo garantiza `armarSmsAtrapado`.
 */
import { armarSmsAtrapado, type RespuestaHeridos } from "@/content/atrapado/plantillas-sms";
import { limpiarTelefono } from "./datos-compartidos";

export interface EntradaMensaje {
  plusCode?: string;
  radioM?: number;
  referencia?: string;
  personas?: string;
  heridos?: string;
  telefono?: string;
  /** Hora local de la lectura, "HH:MM". */
  hora?: string;
}

const horaLocal = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
export const horaDeLectura = horaLocal;

export function componerMensajeAtrapado(e: EntradaMensaje): string {
  const personas = e.personas === "5+" ? "5+" : e.personas && e.personas !== "no-se" ? Number(e.personas) : undefined;
  return armarSmsAtrapado({
    plusCode: e.plusCode,
    radioM: e.radioM,
    referencia: e.referencia,
    personas: Number.isNaN(personas) ? undefined : personas,
    heridos: (e.heridos as RespuestaHeridos | undefined) ?? undefined,
    telefono: e.telefono ? limpiarTelefono(e.telefono) : undefined,
    hora: e.hora,
  });
}
