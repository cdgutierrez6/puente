import { NIVELES_URGENCIA, type FaseIncidente } from "../domain/enums";
import { FICHAS, LISTA_FICHAS } from "./fichas";
import type { AmenazaId, CodigoFicha, Ficha, PerfilTemporal, Visibilidad } from "./tipos";

/**
 * Matriz ficha x amenaza (12b §5.3) y perfil temporal de cada amenaza.
 *
 * Es una HIPÓTESIS DE DISEÑO, no datos de uso: se valida con la prueba de 5 personas y con un
 * coordinador por clúster antes de darla por buena. Por eso vive como dato legible (listas por
 * amenaza) y no escondida en lógica: corregirla es editar una línea.
 */

/** Cuántas fichas se ven sin tocar "Ver más" (cuadrícula de 2x4 en 320 px). */
export const MAX_FICHAS_VISIBLES = 8;

/** Estas tres nunca bajan a "Ver más" si la matriz las marca visibles (12b §5.3). */
const FICHAS_NUNCA_DEGRADADAS: readonly CodigoFicha[] = ["ATRAPADO", "HERIDOS", "OTRA_COSA"];

// ── Perfil temporal ────────────────────────────────────────────────────────────

/**
 * Perfil de cada amenaza. `Record<AmenazaId, ...>` hace que un tipo nuevo sin entrada NO compile
 * (invariante 10). OTRO se trata como SUBITO "por seguridad": lo súbito muestra primero a quien
 * está en peligro de muerte (12b §3.2).
 */
export const PERFIL_TEMPORAL: Readonly<Record<AmenazaId, PerfilTemporal>> = {
  SISMO: "SUBITO",
  DESLIZAMIENTO: "SUBITO",
  AVENIDA_TORRENCIAL: "SUBITO",
  TSUNAMI: "SUBITO",
  TORMENTA_SEVERA: "SUBITO",
  AVALANCHA_NIEVE: "SUBITO",
  OTRO: "SUBITO",
  INUNDACION: "ANUNCIADO",
  INCENDIO: "ANUNCIADO",
  INCENDIO_FORESTAL: "ANUNCIADO",
  ERUPCION_VOLCANICA: "ANUNCIADO",
  CICLON_TROPICAL: "ANUNCIADO",
  SEQUIA: "LENTO",
  OLA_DE_CALOR: "LENTO",
  OLA_DE_FRIO: "LENTO",
};

export function perfilTemporal(amenaza: AmenazaId): PerfilTemporal {
  return PERFIL_TEMPORAL[amenaza];
}

// ── Matriz ─────────────────────────────────────────────────────────────────────

interface ColumnaMatriz {
  /** Fichas marcadas "●" en 12b §5.3. */
  readonly visibles: readonly CodigoFicha[];
  /** Fichas marcadas "○". Las "—" simplemente no están: no se ofrecen. */
  readonly verMas: readonly CodigoFicha[];
}

const SISMO: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "MEDICINAS", "AGUA", "COMIDA", "REFUGIO", "CASA_DANADA", "COMUNICAR", "BUSCO_PERSONA", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "EMBARAZO_BEBE", "COMIDA_BEBE", "COBIJAS_ABRIGO", "HIGIENE", "SALIR", "AYUDA_MOVILIDAD",
    "AYUDA_SENSORIAL", "ANIMALES", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL", "LIMPIEZA",
  ],
};

const DESLIZAMIENTO: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "REFUGIO", "SALIR", "AYUDA_MOVILIDAD", "BUSCO_PERSONA", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "COBIJAS_ABRIGO",
    "CASA_DANADA", "HIGIENE", "COMUNICAR", "AYUDA_SENSORIAL", "ANIMALES", "NINO_SOLO", "RIESGO_PROTECCION",
    "APOYO_EMOCIONAL", "LIMPIEZA",
  ],
};

const AVENIDA_TORRENCIAL: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "AGUA", "REFUGIO", "SALIR", "BUSCO_PERSONA", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "COBIJAS_ABRIGO",
    "CASA_DANADA", "HIGIENE", "COMUNICAR", "AYUDA_MOVILIDAD", "AYUDA_SENSORIAL", "ANIMALES", "NINO_SOLO",
    "RIESGO_PROTECCION", "APOYO_EMOCIONAL", "LIMPIEZA",
  ],
};

const INUNDACION: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "AGUA", "COMIDA", "REFUGIO", "HIGIENE", "SALIR", "AYUDA_MOVILIDAD", "ANIMALES", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "BROTE", "COMIDA_BEBE", "SUSTENTO", "COBIJAS_ABRIGO", "CASA_DANADA",
    "COMUNICAR", "AYUDA_SENSORIAL", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL", "LIMPIEZA", "BUSCO_PERSONA",
  ],
};

const ERUPCION_VOLCANICA: ColumnaMatriz = {
  visibles: ["HERIDOS", "ENFERMO_GRAVE", "REFUGIO", "MASCARILLAS", "SALIR", "AYUDA_MOVILIDAD", "ANIMALES", "OTRA_COSA"],
  verMas: [
    "ATRAPADO", "MEDICINAS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "COBIJAS_ABRIGO",
    "CASA_DANADA", "HIGIENE", "COMUNICAR", "AYUDA_SENSORIAL", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL",
    "LIMPIEZA", "BUSCO_PERSONA",
  ],
};

const TSUNAMI: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "REFUGIO", "SALIR", "AYUDA_MOVILIDAD", "BUSCO_PERSONA", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "COBIJAS_ABRIGO", "CASA_DANADA",
    "HIGIENE", "COMUNICAR", "AYUDA_SENSORIAL", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL",
  ],
};

const INCENDIO_FORESTAL: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "ENFERMO_GRAVE", "REFUGIO", "MASCARILLAS", "SALIR", "AYUDA_MOVILIDAD", "ANIMALES", "OTRA_COSA"],
  verMas: [
    "MEDICINAS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "CASA_DANADA", "COMUNICAR",
    "AYUDA_SENSORIAL", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL", "BUSCO_PERSONA",
  ],
};

/** Tormenta severa y ciclón comparten columna ("Tor") en 12b. */
const TORMENTA: ColumnaMatriz = {
  visibles: ["ATRAPADO", "HERIDOS", "REFUGIO", "CASA_DANADA", "COMUNICAR", "SALIR", "OTRA_COSA"],
  verMas: [
    "ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "COBIJAS_ABRIGO",
    "HIGIENE", "AYUDA_MOVILIDAD", "AYUDA_SENSORIAL", "ANIMALES", "NINO_SOLO", "RIESGO_PROTECCION", "APOYO_EMOCIONAL",
    "LIMPIEZA", "BUSCO_PERSONA",
  ],
};

const SEQUIA: ColumnaMatriz = {
  visibles: ["AGUA", "COMIDA", "BROTE", "SUSTENTO", "ANIMALES", "OTRA_COSA"],
  verMas: ["ENFERMO_GRAVE", "MEDICINAS", "EMBARAZO_BEBE", "COMIDA_BEBE", "HIGIENE", "SALIR", "RIESGO_PROTECCION", "APOYO_EMOCIONAL"],
};

const OLA_DE_CALOR: ColumnaMatriz = {
  visibles: ["ENFERMO_GRAVE", "MEDICINAS", "AGUA", "OTRA_COSA"],
  verMas: ["HERIDOS", "EMBARAZO_BEBE", "BROTE", "COMIDA", "COMIDA_BEBE", "SUSTENTO", "AYUDA_MOVILIDAD", "ANIMALES"],
};

const OLA_DE_FRIO: ColumnaMatriz = {
  visibles: ["ENFERMO_GRAVE", "MEDICINAS", "SUSTENTO", "REFUGIO", "COBIJAS_ABRIGO", "ANIMALES", "OTRA_COSA"],
  verMas: ["ATRAPADO", "HERIDOS", "EMBARAZO_BEBE", "AGUA", "COMIDA", "COMIDA_BEBE", "COMUNICAR", "SALIR"],
};

/**
 * Una entrada por amenaza (`Record<AmenazaId, ...>`: tipo nuevo sin columna = no compila).
 * AVALANCHA_NIEVE y OTRO usan la columna de SISMO: "OTRA_COSA + fichas de sismo" (RFC 13 §1.5).
 * INCENDIO (estructural, hoy en el enum) usa la de incendio forestal: la columna de 12b es la única
 * que hay; separar ambas es decisión del contenido, no de este catálogo.
 */
export const MATRIZ_POR_AMENAZA: Readonly<Record<AmenazaId, ColumnaMatriz>> = {
  SISMO,
  DESLIZAMIENTO,
  AVENIDA_TORRENCIAL,
  INUNDACION,
  ERUPCION_VOLCANICA,
  TSUNAMI,
  INCENDIO: INCENDIO_FORESTAL,
  INCENDIO_FORESTAL,
  TORMENTA_SEVERA: TORMENTA,
  CICLON_TROPICAL: TORMENTA,
  SEQUIA,
  OLA_DE_CALOR,
  OLA_DE_FRIO,
  AVALANCHA_NIEVE: SISMO,
  OTRO: SISMO,
};

// ── Consulta ───────────────────────────────────────────────────────────────────

export interface FichasParaAmenaza {
  readonly visibles: readonly Ficha[];
  readonly verMas: readonly Ficha[];
}

/** Menor número = más urgente. Sin urgencia (BUSCO_PERSONA) va al final. */
function rangoUrgencia(ficha: Ficha): number {
  if (!ficha.creaCaso || ficha.urgenciaMinima === null) return NIVELES_URGENCIA.length;
  return NIVELES_URGENCIA.indexOf(ficha.urgenciaMinima);
}

function numeroEnCatalogo(ficha: Ficha): number {
  return LISTA_FICHAS.indexOf(ficha);
}

function porUrgenciaYCatalogo(a: Ficha, b: Ficha): number {
  return rangoUrgencia(a) - rangoUrgencia(b) || numeroEnCatalogo(a) - numeroEnCatalogo(b);
}

/** ATRAPADO primero y OTRA_COSA siempre última (12b §5.1 reglas 3 y catálogo #26); el resto, tal cual. */
function ordenParaMostrar(fichas: readonly Ficha[]): Ficha[] {
  const peso = (f: Ficha) => (f.codigo === "ATRAPADO" ? 0 : f.codigo === "OTRA_COSA" ? 2 : 1);
  return [...fichas].sort((a, b) => peso(a) - peso(b));
}

/**
 * Fichas que se ofrecen para una amenaza.
 *
 * Reglas (12b §5.1 y §5.3):
 *  - Máximo 8 visibles. Si la matriz marca más, entran primero ATRAPADO, HERIDOS y OTRA_COSA y se
 *    completa por urgencia (y, a igual urgencia, por orden del catálogo); lo que sobra baja a "Ver más".
 *  - LIMPIEZA solo se ofrece en fase RECUPERACION.
 *  - "Ver más" nunca repite OTRA_COSA (ya está visible) y conserva el orden del catálogo.
 *  - Hipótesis de diseño: con este recorte BUSCO_PERSONA queda en "Ver más" en sismo; es decisión
 *    pendiente de la prueba con 5 personas, no un error del código.
 */
export function fichasParaAmenaza(amenaza: AmenazaId, fase: FaseIncidente = "AGUDA"): FichasParaAmenaza {
  const columna = MATRIZ_POR_AMENAZA[amenaza];
  const ofrecible = (codigo: CodigoFicha) => FICHAS[codigo].soloFase === undefined || FICHAS[codigo].soloFase === fase;

  const marcadasVisibles = columna.visibles.filter(ofrecible).map((c) => FICHAS[c]);
  const protegidas = marcadasVisibles.filter((f) => FICHAS_NUNCA_DEGRADADAS.includes(f.codigo));
  const resto = marcadasVisibles.filter((f) => !FICHAS_NUNCA_DEGRADADAS.includes(f.codigo)).sort(porUrgenciaYCatalogo);

  const cupo = Math.max(0, MAX_FICHAS_VISIBLES - protegidas.length);
  const visibles = ordenParaMostrar([...protegidas, ...resto.slice(0, cupo)]);
  const desbordadas = resto.slice(cupo);

  const verMas = [...desbordadas, ...columna.verMas.filter(ofrecible).map((c) => FICHAS[c])]
    .filter((f) => f.codigo !== "OTRA_COSA")
    .sort((a, b) => numeroEnCatalogo(a) - numeroEnCatalogo(b));

  return { visibles, verMas };
}

/** Visibilidad de una ficha para una amenaza según la matriz cruda; `null` = no se ofrece. */
export function visibilidadEnMatriz(amenaza: AmenazaId, codigo: CodigoFicha): Visibilidad | null {
  const columna = MATRIZ_POR_AMENAZA[amenaza];
  if (columna.visibles.includes(codigo)) return "visible";
  if (columna.verMas.includes(codigo)) return "ver_mas";
  return null;
}
