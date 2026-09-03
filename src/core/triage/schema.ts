import { z } from "zod";
import {
  CATEGORIAS_NECESIDAD,
  NIVELES_URGENCIA,
  CONFIANZAS_TRIAGE,
} from "../domain/enums";

/**
 * Esquema zod de la SALIDA del modelo de triage (sin `fuente`, que la fija el código).
 * Se usa para (a) construir el input_schema del tool use de Claude y (b) re-validar la
 * respuesta del modelo antes de confiar en ella. La gramática garantiza forma, no semántica
 * → esta re-validación es la red de seguridad.
 */
export const flagsSchema = z.object({
  ninos: z.boolean(),
  adultosMayores: z.boolean(),
  discapacidad: z.boolean(),
  embarazadas: z.boolean(),
  heridos: z.boolean(),
  atrapados: z.boolean(),
});

export const resultadoModeloSchema = z.object({
  categoriaPrimaria: z.enum(CATEGORIAS_NECESIDAD),
  categoriasSecundarias: z.array(z.enum(CATEGORIAS_NECESIDAD)).max(4).default([]),
  urgencia: z.enum(NIVELES_URGENCIA),
  ubicacionTexto: z.string().max(500).nullable().default(null),
  numeroPersonas: z.number().int().min(0).max(100000).nullable().default(null),
  flags: flagsSchema,
  confianza: z.enum(CONFIANZAS_TRIAGE),
  resumen: z.string().max(300),
});

export type ResultadoModelo = z.infer<typeof resultadoModeloSchema>;

/**
 * JSON Schema para el tool use de Claude (equivalente al zod de arriba).
 * Se mantiene explícito —y no derivado— para controlar `additionalProperties:false`
 * y las descripciones que guían al modelo.
 */
export const TOOL_INPUT_SCHEMA = {
  type: "object" as const,
  additionalProperties: false,
  required: [
    "categoriaPrimaria",
    "categoriasSecundarias",
    "urgencia",
    "ubicacionTexto",
    "numeroPersonas",
    "flags",
    "confianza",
    "resumen",
  ],
  properties: {
    categoriaPrimaria: { type: "string", enum: [...CATEGORIAS_NECESIDAD] },
    categoriasSecundarias: {
      type: "array",
      items: { type: "string", enum: [...CATEGORIAS_NECESIDAD] },
      maxItems: 4,
    },
    urgencia: { type: "string", enum: [...NIVELES_URGENCIA] },
    ubicacionTexto: { type: ["string", "null"], maxLength: 500 },
    numeroPersonas: { type: ["integer", "null"], minimum: 0, maximum: 100000 },
    flags: {
      type: "object",
      additionalProperties: false,
      required: ["ninos", "adultosMayores", "discapacidad", "embarazadas", "heridos", "atrapados"],
      properties: {
        ninos: { type: "boolean" },
        adultosMayores: { type: "boolean" },
        discapacidad: { type: "boolean" },
        embarazadas: { type: "boolean" },
        heridos: { type: "boolean" },
        atrapados: { type: "boolean" },
      },
    },
    confianza: { type: "string", enum: [...CONFIANZAS_TRIAGE] },
    resumen: { type: "string", maxLength: 300 },
  },
};
