import type {
  ViaIntake,
  BaseLicitud,
  CategoriaNecesidad,
  NivelUrgencia,
  FlagsVulnerabilidad,
} from "../domain/enums";

/**
 * Lógica PURA de intake (sin IO): base de licitud y tiempos de vida del dato.
 * Separada de la persistencia para poder testearla sin DB.
 */

/** Frescura del caso: tras esto se marca "desactualizado" y pide re-confirmación (lección Verificado19s). */
export const FRESCURA_HORAS = 72;

/** Retención de PII: al vencer, la PII se purga/anonimiza (finalidad, Ley 1581). */
export const PII_TTL_DIAS = 180;

/**
 * Base de licitud del tratamiento (Ley 1581):
 *  - AUTO_REPORTE → CONSENTIMIENTO (la persona autoriza).
 *  - TERCERO → INTERES_VITAL (riesgo de vida; sin consentimiento previo, minimización estricta).
 */
export function derivarBaseLicitud(via: ViaIntake): BaseLicitud {
  return via === "AUTO_REPORTE" ? "CONSENTIMIENTO" : "INTERES_VITAL";
}

export interface TiemposVida {
  caducaEn: Date; // frescura del caso
  caducaPiiAt: Date; // purga de PII
}

export function calcularTiemposVida(ahora: Date): TiemposVida {
  return {
    caducaEn: new Date(ahora.getTime() + FRESCURA_HORAS * 3_600_000),
    caducaPiiAt: new Date(ahora.getTime() + PII_TTL_DIAS * 86_400_000),
  };
}

/**
 * Resumen PÚBLICO seguro. Se construye SOLO con campos estructurados (categoría, urgencia,
 * banderas, nº personas) — NUNCA con el texto libre ni con el resumen del modelo, que podrían
 * filtrar datos personales. Este es el string que ven las superficies públicas/coordinación.
 */
export function resumenPublicoSeguro(t: {
  categoriaPrimaria: CategoriaNecesidad;
  urgencia: NivelUrgencia;
  flags: FlagsVulnerabilidad;
  numeroPersonas: number | null;
}): string {
  const partes: string[] = [
    t.categoriaPrimaria.replace(/_/g, " ").toLowerCase(),
    `urgencia ${t.urgencia.toLowerCase().replace(/_/g, " ")}`,
  ];
  const vulnerables = (Object.keys(t.flags) as (keyof FlagsVulnerabilidad)[]).filter(
    (k) => t.flags[k],
  );
  if (vulnerables.length) partes.push(`vulnerables: ${vulnerables.join(", ")}`);
  if (t.numeroPersonas) partes.push(`${t.numeroPersonas} personas`);
  return partes.join(" · ");
}

/** ¿Este intake trae PII que deba guardarse en la tabla segregada? */
export function tienePii(input: {
  contacto?: { nombre?: string; telefono?: string; direccionExacta?: string };
  latExacta?: number;
  texto?: string;
}): boolean {
  const c = input.contacto;
  return Boolean(
    c?.nombre || c?.telefono || c?.direccionExacta || input.latExacta != null || input.texto,
  );
}

/** Vida de un caso creado en modo demo: los datos de ejemplo de visitantes no deben acumularse. */
export const CASO_DEMO_TTL_HORAS = 24;

/**
 * Tiempos de vida en demo: tanto la frescura como el vencimiento (`caducaPiiAt`, la columna que
 * barre el cron) caen a las 24 h, en vez de 72 h / 180 días.
 */
export function calcularTiemposVidaDemo(ahora: Date): TiemposVida {
  const vence = new Date(ahora.getTime() + CASO_DEMO_TTL_HORAS * 3_600_000);
  return { caducaEn: vence, caducaPiiAt: vence };
}
