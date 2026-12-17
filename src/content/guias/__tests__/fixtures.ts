/**
 * Fixtures de PRUEBA. Nada de aquí es contenido real ni sale a producción: los textos y las
 * fuentes son inventados para ejercitar las reglas (REGLA: cero datos inventados en producción;
 * en tests, rotulados). Los hosts son los de la lista blanca porque eso es lo que se prueba.
 */
import { hashDelTexto } from "../revisiones";
import type { Consejo, Fuente, Revision, RolRevision } from "../tipos";
import type { DatosGuia } from "../resolver";

export const HOY = "2026-12-15";

export const aFuente = (over: Partial<Fuente> = {}): Fuente => ({
  id: "F-PRUEBA-01",
  entidad: "UNGRD (fixture)",
  titulo: "Documento de prueba",
  url: "https://portal.gestiondelriesgo.gov.co/prueba",
  tipo: "primaria",
  paisEmisor: "CO",
  fechaConsulta: "2026-12-01",
  ...over,
});

export const aConsejo = (over: Partial<Consejo> = {}): Consejo => ({
  id: "sismo.durante.prueba-uno",
  amenaza: "SISMO",
  fase: "durante",
  prioridad: "VIDA",
  orden: 1,
  ambito: { pais: "CO" },
  texto: { es: "Cúbrete la cabeza y busca un lugar firme." },
  fuentes: [{ fuenteId: "F-PRUEBA-01" }],
  certeza: "A",
  dependePais: false,
  bloqueos: [],
  version: 1,
  estado: "publicada",
  vigenteDesde: "2026-12-01",
  proximaRevision: "2027-05-30",
  ...over,
});

let contadorFirmas = 0;
/** Firma `roles` del consejo con revisores distintos y el hash vigente de su texto. */
export function firmar(c: Consejo, roles: RolRevision[], over: Partial<Revision> = {}): Revision[] {
  return roles.map((rol) => ({
    consejoId: c.id,
    version: c.version,
    rol,
    revisor: `Revisor ${rol} ${++contadorFirmas}`,
    organizacion: "Organización de prueba",
    fecha: "2026-12-05",
    resultado: "aprobado",
    hashTexto: hashDelTexto(c.texto, c.textoCorto),
    ...over,
  }));
}

export const ROLES_BASE: RolRevision[] = ["contenido", "idioma-es"];

/** Un consejo `publicada` válido de punta a punta, con sus firmas y su fuente. */
export function datosValidos(over: Partial<Consejo> = {}, roles: RolRevision[] = ROLES_BASE): DatosGuia & { consejo: Consejo } {
  const consejo = aConsejo(over);
  return { consejo, consejos: [consejo], revisiones: firmar(consejo, roles), fuentes: [aFuente()] };
}

/** Cinco consejos válidos del mismo grupo (el mínimo del invariante 4). */
export function grupoDeCinco(base: Partial<Consejo> = {}, roles: RolRevision[] = ROLES_BASE): DatosGuia {
  const consejos = [1, 2, 3, 4, 5].map((n) =>
    aConsejo({
      id: `sismo.durante.prueba-${n}`,
      orden: n,
      prioridad: n <= 2 ? "VIDA" : "SEGURIDAD",
      ...base,
    }),
  );
  return { consejos, revisiones: consejos.flatMap((c) => firmar(c, roles)), fuentes: [aFuente()] };
}
