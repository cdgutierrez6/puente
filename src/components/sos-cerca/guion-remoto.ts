/**
 * Guion para la llamada del familiar o testigo REMOTO (juez 14, corrección d.2; T10.12).
 *
 * Función pura: convierte lo que la persona sabe en frases para decir por teléfono. No inventa
 * protocolo: solo ordena datos que el número local puede pedir. Lo que falta se dice "No sé",
 * porque callar un dato desconocido es peor que decir que no se sabe.
 */
import type { RespuestaHeridos } from "@/content/atrapado/plantillas-sms";

export interface DatosRemoto {
  referencia: string;
  municipio: string;
  /** Chip: "1".."4", "5+", "no-se" o vacío. */
  personas?: string;
  heridos?: RespuestaHeridos;
  ultimoContacto: string;
  telefonoPersona: string;
  telefonoMio: string;
}

export const DATOS_REMOTO_VACIOS: DatosRemoto = {
  referencia: "",
  municipio: "",
  ultimoContacto: "",
  telefonoPersona: "",
  telefonoMio: "",
};

const NO_SE = "No sé";
const o = (v: string) => (v.trim() === "" ? NO_SE : v.trim());

function textoPersonas(id?: string): string {
  if (id === "5+") return "5 o más";
  return id && id !== "no-se" ? id : NO_SE;
}

function textoHeridos(h?: RespuestaHeridos): string {
  if (h === "si") return "Sí";
  if (h === "no") return "No";
  return NO_SE;
}

/** Frases, en el orden en que conviene decirlas. La primera aclara que quien llama NO está allí. */
export function armarGuionRemoto(d: DatosRemoto): string[] {
  const lugar = [d.referencia.trim(), d.municipio.trim()].filter(Boolean).join(", ");
  return [
    "Llamo por una persona atrapada. Yo no estoy en el lugar.",
    `Lugar: ${lugar || NO_SE}.`,
    `Personas atrapadas: ${textoPersonas(d.personas)}.`,
    `Heridos: ${textoHeridos(d.heridos)}.`,
    `Último contacto con ella: ${o(d.ultimoContacto)}.`,
    `Su teléfono: ${o(d.telefonoPersona)}.`,
    `Mi teléfono: ${o(d.telefonoMio)}.`,
  ];
}
