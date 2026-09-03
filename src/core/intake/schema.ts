import { z } from "zod";
import { VIAS_INTAKE, CANALES_REPORTE } from "../domain/enums";

/**
 * Esquema de entrada de una solicitud de ayuda (borde de la API).
 * Valida ANTES de tocar lógica o DB. El texto libre se trata como PII y como input adversario.
 */
export const contactoSchema = z.object({
  nombre: z.string().trim().max(200).optional(),
  telefono: z.string().trim().max(40).optional(),
  direccionExacta: z.string().trim().max(300).optional(),
});

export const solicitudSchema = z
  .object({
    texto: z.string().trim().min(3, "Describe brevemente qué necesitas").max(5000),
    codMpio: z.string().regex(/^\d{5}$/, "Municipio inválido"),
    viaIntake: z.enum(VIAS_INTAKE),
    canal: z.enum(CANALES_REPORTE).default("WEB"),
    ubicacionTexto: z.string().trim().max(500).optional(),
    contacto: contactoSchema.optional(),
    latExacta: z.number().gte(-90).lte(90).optional(),
    lngExacta: z.number().gte(-180).lte(180).optional(),
    // Consentimiento explícito. Obligatorio en AUTO_REPORTE (base = consentimiento).
    consentimiento: z.boolean().default(false),
  })
  .refine((d) => d.viaIntake !== "AUTO_REPORTE" || d.consentimiento === true, {
    message: "El consentimiento es obligatorio cuando te reportas a ti mismo",
    path: ["consentimiento"],
  })
  // lat y lng deben venir juntos o ninguno.
  .refine((d) => (d.latExacta == null) === (d.lngExacta == null), {
    message: "Latitud y longitud deben ir juntas",
    path: ["latExacta"],
  });

export type EntradaSolicitud = z.infer<typeof solicitudSchema>;
