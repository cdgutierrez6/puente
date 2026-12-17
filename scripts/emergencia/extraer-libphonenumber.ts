/**
 * Extrae, del ShortNumberMetadata.xml de libphonenumber (Apache-2.0), los números de emergencia
 * por país. Función PURA (sin red) para poder probarla. libphonenumber dice QUÉ números son de
 * emergencia, no a qué servicio van: por eso todo sale como "general" y confianza "media".
 */
import type { EmergencyNumberRecord } from "../../src/content/emergencia/tipos";

const FILA_TERRITORIO = /<territory\b[^>]*\bid="([A-Z]{2})"[^>]*>([\s\S]*?)<\/territory>/g;
const BLOQUE_EMERGENCIA = /<emergency>[\s\S]*?<nationalNumberPattern>([\s\S]*?)<\/nationalNumberPattern>/;

/** Devuelve los números literales de un patrón tipo "112|119|123". Descarta patrones con regex. */
export function numerosLiteralesDePatron(patron: string): string[] {
  const limpio = patron.replace(/\s+/g, "");
  return limpio.split("|").filter((p) => /^\d{2,6}$/.test(p));
}

export function extraerRegistrosMedia(xml: string, fechaConsulta: string, proximaRevision: string, fuenteUrl: string) {
  const registros: EmergencyNumberRecord[] = [];
  for (const [, iso2, cuerpo] of xml.matchAll(FILA_TERRITORIO)) {
    const patron = cuerpo.match(BLOQUE_EMERGENCIA)?.[1];
    const numeros = patron ? numerosLiteralesDePatron(patron) : [];
    if (numeros.length === 0) continue;
    registros.push({
      iso2,
      numeroPrincipal: numeros[0],
      servicios: numeros.map((numero) => ({ tipo: "general", numero, etiqueta: "Emergencias (sin curar)" })),
      confianza: "media",
      fuentePrimariaUrl: fuenteUrl,
      fechaConsulta,
      verificadoPor: "libphonenumber ShortNumberMetadata.xml (sembrado automático)",
      proximaRevision,
    });
  }
  return registros;
}
