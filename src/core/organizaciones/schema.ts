import { z } from "zod";
import { CATEGORIAS_NECESIDAD } from "../domain/enums";

/**
 * Entrada del registro self-service de una organización/colectivo. Valida en el borde.
 * La org queda NO_VERIFICADA (pendiente); un coordinador debe aprobarla antes de operar.
 */
export const registroOrgSchema = z
  .object({
    nombre: z.string().trim().min(3, "El nombre de la organización es muy corto").max(160),
    contactoNombre: z.string().trim().min(2, "Indica un nombre de contacto").max(120),
    email: z.string().trim().toLowerCase().email("Correo inválido"),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(200),
    descripcion: z.string().trim().min(10, "Cuéntanos qué puede aportar tu organización").max(2000),
    categorias: z.array(z.enum(CATEGORIAS_NECESIDAD)).min(1, "Elige al menos una categoría").max(8),
    // Municipios de cobertura (código DANE 5 dígitos). Vacío = cobertura amplia (todo el país).
    zonaCobertura: z.array(z.string().regex(/^\d{5}$/)).max(1200).default([]),
    acuerdoDatos: z.literal(true, { errorMap: () => ({ message: "Debes aceptar el tratamiento de datos" }) }),
  });

export type RegistroOrg = z.infer<typeof registroOrgSchema>;
