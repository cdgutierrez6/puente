/**
 * Resolver de consejos (T10.4; 10b §6.3). ÚNICA puerta por la que un consejo llega a una pantalla.
 *
 * Toda UI (T10.10, T10.12, T10.15, ...) debe pedir los consejos con `resolverConsejos` y nunca
 * leer el registro directamente: así "no se renderiza lo no firmado" es una propiedad de un solo
 * lugar, probada una vez, y no una promesa repartida por los componentes.
 *
 * Es defensa en profundidad: aunque alguien ponga `estado: "publicada"` a mano, el consejo sigue
 * fuera si le faltan firmas, fuente de lista blanca, o si trae una frase prohibida.
 */
import { resolverNumerosEmergencia } from "@/content/emergencia/resolver";
import { RESPALDO_GLOBAL } from "@/content/emergencia/tipos";
import { buscarFuente, esFuenteUngrd, FUENTES, problemasDeFuente } from "./fuentes";
import { etiquetaDeRevision, firmasVigentes, inglesFirmado, REVISIONES } from "./revisiones";
import {
  AVISO_IDIOMA_SIN_FIRMA,
  AVISO_NO_OFICIAL_DEL_PAIS,
  AVISO_PENDIENTE_REVISION,
  AVISO_PROVISIONAL_SIN_FIRMA,
  CERTEZAS_PUBLICABLES,
  FASES_DE_ATRAPAMIENTO,
  FRASES_PROHIBIDAS,
  MAX_CARACTERES_TEXTO_CORTO,
  PLACEHOLDERS_PERMITIDOS,
  TIEMPO_EN_ATRAPAMIENTO,
  type Amenaza,
  type Consejo,
  type CondicionesConsejo,
  type FaseConsejo,
  type Fuente,
  type IdiomaGuia,
  type Placeholder,
  type Prioridad,
  type Revision,
} from "./tipos";

/**
 * Consejos registrados. Hoy vacío (0 publicados, T10.4). T10.9 y T10.14 añaden aquí sus arreglos
 * (`...CONSEJOS_ATRAPADO`): es el único punto de edición del registro.
 */
export const CONSEJOS_REGISTRADOS: readonly Consejo[] = [];

/** Los datos que el resolver necesita; inyectables para probar con fixtures sin tocar el registro real. */
export interface DatosGuia {
  consejos: readonly Consejo[];
  revisiones: readonly Revision[];
  fuentes: readonly Fuente[];
}

export const DATOS_REGISTRADOS: DatosGuia = {
  consejos: CONSEJOS_REGISTRADOS,
  revisiones: REVISIONES,
  fuentes: FUENTES,
};

/** Entidad sismológica por país. Sin entrada, un consejo que la nombra no se muestra (no se inventa). */
const ENTIDAD_SISMOLOGICA_POR_PAIS: Readonly<Record<string, string>> = {
  CO: "Servicio Geológico Colombiano",
};

// ── Lint de texto: reglas de contenido que no pueden quedar a criterio de quien lo lee ───

const PATRON_PLACEHOLDER = /\{([A-Z_]+)\}/g;
const NUMERO_LITERAL = /\d{2,}/;

/** Problemas de UN texto (lista vacía = limpio). */
function problemasDeUnTexto(texto: string, fase: FaseConsejo): string[] {
  const p: string[] = [];
  for (const { patron, razon } of FRASES_PROHIBIDAS) {
    if (patron.test(texto)) p.push(`frase prohibida (${razon})`);
  }
  for (const m of texto.matchAll(PATRON_PLACEHOLDER)) {
    if (!(PLACEHOLDERS_PERMITIDOS as readonly string[]).includes(m[1])) p.push(`placeholder desconocido {${m[1]}}`);
  }
  // Invariante 5: los números (emergencia, teléfonos, distancias) salen de un registro, no del texto.
  if (NUMERO_LITERAL.test(texto.replace(PATRON_PLACEHOLDER, ""))) {
    p.push("número literal: usa {NUMERO_EMERGENCIA} o escribe la cantidad con palabras");
  }
  if (FASES_DE_ATRAPAMIENTO.includes(fase) && TIEMPO_EN_ATRAPAMIENTO.test(texto)) {
    p.push("cifra de tiempo en fase de atrapamiento");
  }
  return p;
}

/** Problemas de todos los textos del consejo y de la longitud de `textoCorto`. */
export function problemasDeTexto(consejo: Consejo): string[] {
  const textos: Array<[string, string | undefined]> = [
    ["texto.es", consejo.texto.es],
    ["texto.en", consejo.texto.en],
    ["textoCorto.es", consejo.textoCorto?.es],
    ["textoCorto.en", consejo.textoCorto?.en],
  ];
  const p: string[] = [];
  for (const [campo, valor] of textos) {
    if (valor === undefined) continue;
    if (valor.trim() === "") p.push(`${campo} está vacío`);
    p.push(...problemasDeUnTexto(valor, consejo.fase).map((x) => `${campo}: ${x}`));
  }
  for (const [campo, valor] of [
    ["textoCorto.es", consejo.textoCorto?.es],
    ["textoCorto.en", consejo.textoCorto?.en],
  ] as const) {
    if (valor !== undefined && valor.length > MAX_CARACTERES_TEXTO_CORTO) {
      p.push(`${campo} pasa de ${MAX_CARACTERES_TEXTO_CORTO} caracteres`);
    }
  }
  return p;
}

// ── Puerta de renderizado ──────────────────────────────────────────────────────────────

/**
 * Motivo por el que un consejo NO se puede mostrar, o null si sí. Devuelve el PRIMER motivo: sirve
 * tanto a la UI (decidir) como a los tests y a quien depura un consejo que "no sale".
 */
export function motivoNoRenderizable(consejo: Consejo, datos: DatosGuia = DATOS_REGISTRADOS): string | null {
  if (consejo.bloqueos.length > 0) return `bloqueado: ${consejo.bloqueos.join(", ")}`;
  if (consejo.estado !== "publicada" && consejo.estado !== "publicada_provisional") {
    return `estado ${consejo.estado}`;
  }
  if (!CERTEZAS_PUBLICABLES.includes(consejo.certeza)) return `certeza ${consejo.certeza} no es publicable`;

  if (consejo.fuentes.length === 0) return "sin fuente";
  const fuentes: Fuente[] = [];
  for (const ref of consejo.fuentes) {
    const f = buscarFuente(ref.fuenteId, datos.fuentes);
    if (!f) return `fuente ${ref.fuenteId} no registrada`;
    const problemas = problemasDeFuente(f);
    if (problemas.length) return `fuente ${f.id}: ${problemas.join("; ")}`;
    fuentes.push(f);
  }
  if (consejo.prioridad === "VIDA" && !fuentes.some((f) => f.tipo === "primaria")) {
    return "consejo de VIDA sin fuente primaria";
  }

  const problemasTexto = problemasDeTexto(consejo);
  if (problemasTexto.length) return `texto: ${problemasTexto[0]}`;

  if (consejo.estado === "publicada_provisional") {
    // Excepción D-13-3: tan estrecha como se aprobó. Cualquier otra cosa, a revisión con firma.
    if (consejo.fase !== "atrapado") return "publicada_provisional solo vale para la fase atrapado";
    if (consejo.prioridad !== "VIDA") return "publicada_provisional solo vale para prioridad VIDA";
    if (!fuentes.some((f) => f.tipo === "primaria" && esFuenteUngrd(f))) {
      return "publicada_provisional exige fuente primaria de la UNGRD";
    }
    return null;
  }

  const firmas = firmasVigentes(consejo, datos.revisiones);
  if (!firmas.firmado) return firmas.motivo;
  return null;
}

// ── Resolución por (amenaza, fase, país, idioma, contexto) ─────────────────────────────

export interface ContextoGuia {
  /** País del EVENTO (ISO-2), no del idioma de la persona. null = no se sabe. */
  pais: string | null;
  /** Código DANE del departamento o municipio, si se conoce. */
  region?: string;
  idioma: IdiomaGuia;
  /** Hechos confirmados por la persona. Lo que no se confirma, no se asume. */
  condiciones?: CondicionesConsejo;
  /** AAAA-MM-DD; solo para marcar revisiones vencidas. */
  hoy: string;
}

export interface FuenteMostrable {
  entidad: string;
  titulo: string;
  url: string;
  fechaConsulta: string;
}

export interface ConsejoMostrable {
  id: string;
  prioridad: Prioridad;
  texto: string;
  textoCorto?: string;
  idiomaServido: IdiomaGuia;
  /** Avisos que la UI debe mostrar junto al consejo. */
  avisos: string[];
  /** "Revisada por X el AAAA-MM-DD" o el rótulo provisional. Nunca vacío. */
  etiquetaRevision: string;
  provisional: boolean;
  /** true = su `proximaRevision` ya pasó: se sigue mostrando, pero el job de vigencia debe actuar. */
  revisionVencida: boolean;
  fuentes: FuenteMostrable[];
}

export type ResultadoGuia =
  | { estado: "publicada"; consejos: ConsejoMostrable[] }
  /** Nada que se pueda mostrar: la UI muestra este aviso y el enlace a la autoridad. */
  | { estado: "pendiente"; aviso: string };

const ORDEN_PRIORIDAD: Record<Prioridad, number> = { VIDA: 0, SEGURIDAD: 1, COMODIDAD: 2 };

const mismoPais = (a: string, b: string) => a.trim().toUpperCase() === b.trim().toUpperCase();

function aplicaAlContexto(c: Consejo, ctx: ContextoGuia): boolean {
  if (c.ambito.pais !== "global" && (ctx.pais === null || !mismoPais(c.ambito.pais, ctx.pais))) return false;
  if (c.ambito.regiones?.length) {
    if (!ctx.region || !c.ambito.regiones.some((r) => ctx.region!.startsWith(r))) return false;
  }
  // Una condición declarada que la persona no confirmó deja el consejo fuera (conservador).
  const cond = c.condiciones;
  if (cond) {
    for (const k of Object.keys(cond) as Array<keyof CondicionesConsejo>) {
      if (ctx.condiciones?.[k] !== cond[k]) return false;
    }
  }
  return true;
}

/** Valores de los placeholders según el país del evento; null = no se puede resolver con certeza. */
function valoresPlaceholders(pais: string | null): Record<Placeholder, string | null> {
  const numeros = resolverNumerosEmergencia(pais);
  return {
    NUMERO_EMERGENCIA:
      numeros.estado === "sin-certeza" ? RESPALDO_GLOBAL.join(" o ") : numeros.registro.numeroPrincipal,
    ENTIDAD_SISMOLOGICA: pais ? (ENTIDAD_SISMOLOGICA_POR_PAIS[pais.trim().toUpperCase()] ?? null) : null,
  };
}

/** Sustituye los placeholders; null si alguno no tiene valor (nunca se muestra una llave suelta). */
export function rellenarPlaceholders(texto: string, valores: Record<Placeholder, string | null>): string | null {
  let falta = false;
  const resultado = texto.replace(PATRON_PLACEHOLDER, (_, nombre: string) => {
    const v = valores[nombre as Placeholder];
    if (v == null) falta = true;
    return v ?? "";
  });
  return falta ? null : resultado;
}

function aMostrable(c: Consejo, ctx: ContextoGuia, datos: DatosGuia, valores: Record<Placeholder, string | null>): ConsejoMostrable | null {
  const provisional = c.estado === "publicada_provisional";
  const avisos: string[] = [];

  const quiereIngles = ctx.idioma === "en" && !!c.texto.en;
  const sirveIngles = quiereIngles && !provisional && inglesFirmado(c, datos.revisiones);
  if (quiereIngles && !sirveIngles) avisos.push(AVISO_IDIOMA_SIN_FIRMA);
  const idiomaServido: IdiomaGuia = sirveIngles ? "en" : "es";

  const texto = rellenarPlaceholders(c.texto[idiomaServido] ?? c.texto.es, valores);
  if (texto === null) return null;
  const corto = c.textoCorto ? rellenarPlaceholders(c.textoCorto[idiomaServido] ?? c.textoCorto.es, valores) : undefined;
  if (corto === null) return null;

  if (c.ambito.pais === "global") avisos.push(AVISO_NO_OFICIAL_DEL_PAIS);
  if (provisional) avisos.push(AVISO_PROVISIONAL_SIN_FIRMA);

  const firmas = provisional ? { firmado: false as const } : firmasVigentes(c, datos.revisiones);
  const etiquetaRevision = provisional ? AVISO_PROVISIONAL_SIN_FIRMA : firmas.firmado ? etiquetaDeRevision(firmas.firmas) : "";

  const fuentes = c.fuentes.map((ref) => {
    const f = buscarFuente(ref.fuenteId, datos.fuentes)!;
    return { entidad: f.entidad, titulo: f.titulo, url: f.url, fechaConsulta: f.fechaConsulta };
  });

  return {
    id: c.id,
    prioridad: c.prioridad,
    texto,
    ...(corto !== undefined ? { textoCorto: corto } : {}),
    idiomaServido,
    avisos,
    etiquetaRevision,
    provisional,
    revisionVencida: c.proximaRevision < ctx.hoy,
    fuentes,
  };
}

/**
 * Consejos que SÍ se pueden mostrar para (amenaza, fase) en este contexto, o el aviso de
 * "pendiente de revisión". Orden: VIDA antes que SEGURIDAD antes que COMODIDAD; luego `orden`.
 * El consejo global que un consejo local reemplaza (`reemplazaA`) se omite.
 */
export function resolverConsejos(
  amenaza: Amenaza,
  fase: FaseConsejo,
  ctx: ContextoGuia,
  datos: DatosGuia = DATOS_REGISTRADOS,
): ResultadoGuia {
  const valores = valoresPlaceholders(ctx.pais);
  const candidatos = datos.consejos.filter(
    (c) =>
      c.amenaza === amenaza &&
      c.fase === fase &&
      aplicaAlContexto(c, ctx) &&
      motivoNoRenderizable(c, datos) === null,
  );
  const reemplazados = new Set(candidatos.map((c) => c.reemplazaA).filter((x): x is string => !!x));
  const mostrables = candidatos
    .filter((c) => !reemplazados.has(c.id))
    .sort(
      (a, b) =>
        ORDEN_PRIORIDAD[a.prioridad] - ORDEN_PRIORIDAD[b.prioridad] || a.orden - b.orden || a.id.localeCompare(b.id),
    )
    .map((c) => aMostrable(c, ctx, datos, valores))
    .filter((m): m is ConsejoMostrable => m !== null);

  return mostrables.length > 0
    ? { estado: "publicada", consejos: mostrables }
    : { estado: "pendiente", aviso: AVISO_PENDIENTE_REVISION };
}

/** Consejos con la revisión vencida a `hoy`, para el job de vigencia (invariante 8). */
export function consejosVencidos(hoy: string, consejos: readonly Consejo[] = CONSEJOS_REGISTRADOS): Consejo[] {
  return consejos.filter((c) => c.estado !== "retirada" && c.proximaRevision < hoy);
}
