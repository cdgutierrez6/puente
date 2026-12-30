import type {
  BaseLicitud,
  CategoriaNecesidad,
  FlagsVulnerabilidad,
  NivelPrioridad,
  NivelUrgencia,
  ViaIntake,
} from "../domain/enums";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../domain/enums";
import { FRESCURA_HORAS, derivarBaseLicitud } from "../intake/derivar";
import { coarsearGeo } from "../privacy/geo";
import { calcularPrioridad } from "../triage/prioridad";
import { hashToken } from "../../lib/token";
import {
  PREFIJO_EJEMPLO,
  CLAVE_CASO_RECORRIDO,
  TOKEN_SEGUIMIENTO_DEMO,
  idDemo,
  telefonoFicticio,
} from "./constantes";

/**
 * Datos del demo, construidos por una función PURA: misma `ahora` => mismos datos. Sin Math.random,
 * sin IO, sin Prisma. Así el seed es idempotente por construcción y los invariantes (teléfonos
 * ficticios, k-anonimato, prefijo de ejemplo) se prueban sin base de datos.
 *
 * Todo texto sembrado lleva el prefijo "[Ejemplo]" y ningún dato personal real: personas,
 * direcciones y teléfonos son inventados (los teléfonos, del rango ficticio de `constantes.ts`).
 */

// ── Geografía ────────────────────────────────────────────────────────────────

export interface MunicipioDemo {
  codDane: string;
  codDepto: string;
  nombreDepto: string;
  nombre: string;
  lat: number;
  lng: number;
  /** Casos de ejemplo en este municipio. Cada uno >= K para que el mapa público lo publique. */
  casos: number;
}

/**
 * 8 municipios con casos suficientes para superar el piso de k-anonimato del mapa (K = 5):
 * así `/api/mapa` publica 8 zonas. Centroides aproximados (suficientes para pintar el mapa).
 */
export const MUNICIPIOS_DEMO: readonly MunicipioDemo[] = [
  { codDane: "66001", codDepto: "66", nombreDepto: "Risaralda", nombre: "Pereira", lat: 4.8133, lng: -75.6961, casos: 7 },
  { codDane: "66170", codDepto: "66", nombreDepto: "Risaralda", nombre: "Dosquebradas", lat: 4.8394, lng: -75.6727, casos: 6 },
  { codDane: "66682", codDepto: "66", nombreDepto: "Risaralda", nombre: "Santa Rosa de Cabal", lat: 4.8686, lng: -75.6209, casos: 5 },
  { codDane: "66400", codDepto: "66", nombreDepto: "Risaralda", nombre: "La Virginia", lat: 4.9, lng: -75.8833, casos: 5 },
  { codDane: "66440", codDepto: "66", nombreDepto: "Risaralda", nombre: "Marsella", lat: 4.9347, lng: -75.7364, casos: 5 },
  { codDane: "66088", codDepto: "66", nombreDepto: "Risaralda", nombre: "Belén de Umbría", lat: 5.2, lng: -75.8667, casos: 5 },
  { codDane: "17001", codDepto: "17", nombreDepto: "Caldas", nombre: "Manizales", lat: 5.0703, lng: -75.5138, casos: 5 },
  { codDane: "63001", codDepto: "63", nombreDepto: "Quindío", nombre: "Armenia", lat: 4.5339, lng: -75.6811, casos: 5 },
];

/**
 * Ids de todos los casos que escribe el seed. Lo que esté en el simulacro y no en esta lista lo creó
 * un visitante (ver `caso-visitante.ts`).
 */
export const IDS_CASOS_SEMBRADOS: ReadonlySet<string> = new Set(
  MUNICIPIOS_DEMO.flatMap((m) => Array.from({ length: m.casos }, (_, k) => idDemo(`caso:${m.codDane}:${k}`))),
);

// ── Plantillas de necesidad ──────────────────────────────────────────────────

type EstadoItemDemo = "NUEVO" | "EN_PROGRESO" | "RESUELTO" | "DUPLICADO" | "HECHO_POR_OTROS" | "FUERA_ALCANCE" | "YA_NO_NECESARIO" | "NO_COMPLETADO";
type VerificacionDemo = "NO_VERIFICADO" | "VERIFICADO" | "DISPUTADO";

interface PlantillaItem {
  categoria: CategoriaNecesidad;
  urgencia: NivelUrgencia;
  personas: number;
  estado: EstadoItemDemo;
  flags: Partial<FlagsVulnerabilidad>;
  descripcion: string;
}

interface PlantillaCaso {
  via: ViaIntake;
  verificacion: VerificacionDemo;
  /** Horas desde el reporte. Más de FRESCURA_HORAS => el caso nace "desactualizado" (a propósito). */
  horasAntiguedad: number;
  items: PlantillaItem[];
}

const item = (
  categoria: CategoriaNecesidad,
  urgencia: NivelUrgencia,
  personas: number,
  descripcion: string,
  extra: { estado?: EstadoItemDemo; flags?: Partial<FlagsVulnerabilidad> } = {},
): PlantillaItem => ({ categoria, urgencia, personas, descripcion, estado: extra.estado ?? "NUEVO", flags: extra.flags ?? {} });

/**
 * Mezcla deliberada de prioridades, estados y vías. Los estados ASIGNADO/EN_PROGRESO NO aparecen
 * aquí: solo los lleva el item con reclamo ACTIVO real (los casos destacados de abajo), para que el
 * panel nunca muestre un item "asignado" sin reclamo detrás.
 */
const PLANTILLAS: readonly PlantillaCaso[] = [
  { via: "TERCERO", verificacion: "NO_VERIFICADO", horasAntiguedad: 3, items: [item("RESCATE_BUSQUEDA", "CRITICO_VIDA", 2, "Personas atrapadas bajo escombros de una vivienda.", { flags: { atrapados: true, heridos: true } })] },
  { via: "AUTO_REPORTE", verificacion: "VERIFICADO", horasAntiguedad: 8, items: [item("MEDICO", "URGENTE", 1, "Adulto mayor sin medicamentos para la presión.", { flags: { adultosMayores: true } }), item("AGUA_POTABLE", "MODERADO", 5, "Sin agua potable desde el evento.")] },
  { via: "AUTO_REPORTE", verificacion: "NO_VERIFICADO", horasAntiguedad: 12, items: [item("REFUGIO", "URGENTE", 6, "Vivienda inhabitable; familia durmiendo a la intemperie.", { flags: { ninos: true } })] },
  { via: "TERCERO", verificacion: "VERIFICADO", horasAntiguedad: 20, items: [item("ALIMENTOS", "MODERADO", 12, "Familias sin alimentos tras perder la despensa.", { flags: { ninos: true } })] },
  { via: "AUTO_REPORTE", verificacion: "NO_VERIFICADO", horasAntiguedad: 26, items: [item("HIGIENE", "MODERADO", 4, "Faltan kits de higiene y pañales.", { flags: { ninos: true } })] },
  { via: "TERCERO", verificacion: "DISPUTADO", horasAntiguedad: 30, items: [item("RESCATE_BUSQUEDA", "URGENTE", 3, "Reporte de personas atrapadas que otro vecino contradice.", { flags: { atrapados: true } })] },
  { via: "AUTO_REPORTE", verificacion: "VERIFICADO", horasAntiguedad: 36, items: [item("MEDICO", "CRITICO_VIDA", 1, "Persona con herida profunda que no deja de sangrar.", { flags: { heridos: true } })] },
  { via: "AUTO_REPORTE", verificacion: "VERIFICADO", horasAntiguedad: 40, items: [item("COMUNICACION", "INFORMATIVO", 3, "Sin señal; quieren avisar que están bien.", { estado: "RESUELTO" })] },
  { via: "TERCERO", verificacion: "NO_VERIFICADO", horasAntiguedad: 44, items: [item("REFUGIO", "MODERADO", 9, "Techo dañado por lluvia; necesitan lonas.", { flags: { discapacidad: true } }), item("ALIMENTOS", "INFORMATIVO", 9, "Despensa para dos días.")] },
  { via: "AUTO_REPORTE", verificacion: "NO_VERIFICADO", horasAntiguedad: 52, items: [item("AGUA_POTABLE", "URGENTE", 20, "Barrio completo sin acueducto.", { flags: { ninos: true, adultosMayores: true } })] },
  { via: "TERCERO", verificacion: "VERIFICADO", horasAntiguedad: 58, items: [item("OTROS", "INFORMATIVO", 2, "Mascotas rescatadas que necesitan alimento.", { estado: "FUERA_ALCANCE" })] },
  { via: "AUTO_REPORTE", verificacion: "VERIFICADO", horasAntiguedad: 66, items: [item("ALIMENTOS", "URGENTE", 7, "Comida entregada por otra organización.", { estado: "HECHO_POR_OTROS" })] },
  // Desactualizados a propósito (más de 72 h): muestran cómo se ve la frescura vencida.
  { via: "TERCERO", verificacion: "NO_VERIFICADO", horasAntiguedad: 90, items: [item("REFUGIO", "MODERADO", 3, "Reporte sin reconfirmar desde hace días.", { estado: "NO_COMPLETADO" })] },
  { via: "AUTO_REPORTE", verificacion: "NO_VERIFICADO", horasAntiguedad: 110, items: [item("MEDICO", "MODERADO", 1, "Ya no se necesita: la persona fue atendida.", { estado: "YA_NO_NECESARIO", flags: { embarazadas: true } })] },
];

/** Pareja de duplicados: mismo reporte llegado dos veces (para mostrar el estado DUPLICADO). */
const PLANTILLA_DUPLICADO: PlantillaCaso = {
  via: "TERCERO",
  verificacion: "NO_VERIFICADO",
  horasAntiguedad: 14,
  items: [item("REFUGIO", "URGENTE", 6, "Duplicado del reporte de refugio ya registrado.", { estado: "DUPLICADO" })],
};

const POLITICA_VERSION_DEMO = "demo-1";
const FINALIDAD_DEMO = "Coordinar ayuda humanitaria (datos de ejemplo)";
const DIAS_CONSENTIMIENTO_DEMO = 180;
const DIAS_VIDA_HILO_DEMO = 30;
const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;

// ── Tipos de salida ──────────────────────────────────────────────────────────

export interface CasoDemo {
  id: string;
  codMpio: string;
  geoCoarse: string;
  viaIntake: ViaIntake;
  baseLicitud: BaseLicitud;
  estadoVerificacion: VerificacionDemo;
  prioridad: number;
  prioridadNivel: NivelPrioridad;
  resumenPublico: string;
  creadoEn: Date;
  lastVerifiedAt: Date;
  caducaEn: Date;
  /** Solo el caso del recorrido tiene credencial de seguimiento. */
  seguimientoTokenHash: string | null;
  contacto: { nombre: string; telefono: string; direccionExacta: string; latExacta: number; lngExacta: number; textoOriginal: string };
  consentimiento: { finalidad: string; politicaVersion: string; otorgadoEn: Date; expiraEn: Date } | null;
}

export interface ItemDemo {
  id: string;
  casoId: string;
  categoria: CategoriaNecesidad;
  estado: EstadoItemDemo;
  urgencia: NivelUrgencia;
  numeroPersonas: number;
  descripcion: string;
  flags: FlagsVulnerabilidad;
  creadoEn: Date;
  caducaEn: Date;
}

export interface ReclamoDemo {
  id: string;
  itemId: string;
  estado: "ACTIVO" | "COMPLETADO";
  reclamadoEn: Date;
  completadoEn: Date | null;
}

export interface MensajeDemo {
  id: string;
  emisor: "ORG" | "VICTIMA" | "SISTEMA";
  cuerpo: string;
  creadoEn: Date;
}

export interface HiloDemo {
  id: string;
  reclamoId: string;
  casoId: string;
  estado: "ABIERTA" | "CERRADA";
  creadaEn: Date;
  expiraEn: Date;
  cerradaEn: Date | null;
  motivoCierre: string | null;
  mensajes: MensajeDemo[];
}

export interface DatosDemo {
  casos: CasoDemo[];
  items: ItemDemo[];
  reclamos: ReclamoDemo[];
  hilos: HiloDemo[];
  /** Caso con reclamo ACTIVO e hilo ABIERTO: el que recorre el tour. */
  casoRecorridoId: string;
}

// ── Construcción ─────────────────────────────────────────────────────────────

const flagsDe = (parcial: Partial<FlagsVulnerabilidad>): FlagsVulnerabilidad => ({ ...FLAGS_VULNERABILIDAD_VACIAS, ...parcial });

/** Desplazamiento determinista dentro del municipio, en grados (±~0.5 km). */
const desplazar = (indice: number, paso: number): number => ((indice * paso) % 5 - 2) * 0.004;

function escogerPlantilla(indiceGlobal: number, indiceEnMpio: number): PlantillaCaso {
  if (indiceEnMpio === 4) return PLANTILLA_DUPLICADO; // un duplicado en cada municipio con 5+ casos
  return PLANTILLAS[(indiceGlobal * 5) % PLANTILLAS.length];
}

/** Casos destacados: (clave) -> qué los hace especiales. El resto se genera por plantilla. */
const CLAVE_CASO_HILO_CERRADO = "66170:0";

function plantillaRecorrido(): PlantillaCaso {
  return {
    via: "AUTO_REPORTE",
    verificacion: "VERIFICADO",
    horasAntiguedad: 6,
    items: [item("REFUGIO", "URGENTE", 4, "Familia con un niño pequeño sin techo; ya hay una organización coordinando.", { estado: "EN_PROGRESO", flags: { ninos: true } })],
  };
}

function plantillaHiloCerrado(): PlantillaCaso {
  return {
    via: "TERCERO",
    verificacion: "VERIFICADO",
    horasAntiguedad: 30,
    items: [item("ALIMENTOS", "MODERADO", 5, "Entrega de alimentos completada por una organización.", { estado: "RESUELTO" })],
  };
}

function construirCaso(
  clave: string,
  mpio: MunicipioDemo,
  indiceGlobal: number,
  plantilla: PlantillaCaso,
  ahora: Date,
): { caso: CasoDemo; items: ItemDemo[] } {
  const id = idDemo(`caso:${clave}`);
  const creadoEn = new Date(ahora.getTime() - (plantilla.horasAntiguedad + (indiceGlobal % 3)) * HORA_MS);
  const caducaEn = new Date(creadoEn.getTime() + FRESCURA_HORAS * HORA_MS);

  const items: ItemDemo[] = plantilla.items.map((it, k) => ({
    id: idDemo(`item:${clave}:${k}`),
    casoId: id,
    categoria: it.categoria,
    estado: it.estado,
    urgencia: it.urgencia,
    numeroPersonas: it.personas,
    descripcion: `${PREFIJO_EJEMPLO} ${it.descripcion}`,
    flags: flagsDe(it.flags),
    creadoEn,
    caducaEn,
  }));

  // El caso hereda la prioridad de su item más prioritario (misma función que usa el intake real).
  const prioridades = items.map((it) =>
    calcularPrioridad({
      categoriaPrimaria: it.categoria,
      categoriasSecundarias: [],
      urgencia: it.urgencia,
      ubicacionTexto: null,
      numeroPersonas: it.numeroPersonas,
      flags: it.flags,
      confianza: "MEDIA",
      resumen: "",
      fuente: "REGLAS",
    }),
  );
  const mayor = prioridades.reduce((a, b) => (b.score > a.score ? b : a));

  const latExacta = mpio.lat + desplazar(indiceGlobal, 1);
  const lngExacta = mpio.lng + desplazar(indiceGlobal, 3);
  const esRecorrido = clave === CLAVE_CASO_RECORRIDO;
  const numero = indiceGlobal + 1;

  const caso: CasoDemo = {
    id,
    codMpio: mpio.codDane,
    geoCoarse: coarsearGeo(latExacta, lngExacta).geoCoarse,
    viaIntake: plantilla.via,
    baseLicitud: derivarBaseLicitud(plantilla.via),
    estadoVerificacion: plantilla.verificacion,
    prioridad: mayor.score,
    prioridadNivel: mayor.nivel,
    resumenPublico: `${PREFIJO_EJEMPLO} ${items[0].categoria.replace(/_/g, " ").toLowerCase()} en ${mpio.nombre}`,
    creadoEn,
    lastVerifiedAt: creadoEn,
    caducaEn,
    seguimientoTokenHash: esRecorrido ? hashToken(TOKEN_SEGUIMIENTO_DEMO) : null,
    contacto: {
      nombre: `${PREFIJO_EJEMPLO} Persona ${numero}`,
      telefono: telefonoFicticio(numero),
      direccionExacta: `${PREFIJO_EJEMPLO} Dirección ficticia ${numero}, ${mpio.nombre}`,
      latExacta,
      lngExacta,
      textoOriginal: `${PREFIJO_EJEMPLO} Texto de ejemplo del reporte ${numero}; no corresponde a ninguna persona real.`,
    },
    consentimiento:
      plantilla.via === "AUTO_REPORTE"
        ? {
            finalidad: FINALIDAD_DEMO,
            politicaVersion: POLITICA_VERSION_DEMO,
            otorgadoEn: creadoEn,
            expiraEn: new Date(ahora.getTime() + DIAS_CONSENTIMIENTO_DEMO * DIA_MS),
          }
        : null,
  };
  return { caso, items };
}

function mensaje(clave: string, emisor: MensajeDemo["emisor"], cuerpo: string, creadoEn: Date): MensajeDemo {
  return { id: idDemo(`mensaje:${clave}`), emisor, cuerpo: `${PREFIJO_EJEMPLO} ${cuerpo}`, creadoEn };
}

function construirHilos(casoRecorrido: CasoDemo, itemRecorrido: ItemDemo, casoCerrado: CasoDemo, itemCerrado: ItemDemo, ahora: Date) {
  const hace = (horas: number) => new Date(ahora.getTime() - horas * HORA_MS);
  const reclamoActivo: ReclamoDemo = { id: idDemo("reclamo:activo"), itemId: itemRecorrido.id, estado: "ACTIVO", reclamadoEn: hace(5), completadoEn: null };
  const reclamoCompletado: ReclamoDemo = { id: idDemo("reclamo:completado"), itemId: itemCerrado.id, estado: "COMPLETADO", reclamadoEn: hace(26), completadoEn: hace(4) };

  const hiloAbierto: HiloDemo = {
    id: idDemo("hilo:abierto"),
    reclamoId: reclamoActivo.id,
    casoId: casoRecorrido.id,
    estado: "ABIERTA",
    creadaEn: hace(5),
    expiraEn: new Date(ahora.getTime() + DIAS_VIDA_HILO_DEMO * DIA_MS),
    cerradaEn: null,
    motivoCierre: null,
    mensajes: [
      mensaje("abierto:0", "SISTEMA", "Hilo mediado con datos ficticios. La organización nunca ve tu teléfono.", hace(5)),
      mensaje("abierto:1", "ORG", "Hola, somos del equipo de Cruz de Ayuda (ejemplo). ¿Siguen sin techo esta noche?", hace(4.5)),
      mensaje("abierto:2", "VICTIMA", "Sí, somos 4 personas y hay un niño pequeño.", hace(4)),
      mensaje("abierto:3", "ORG", "Gracias. Estamos coordinando un refugio cercano; te escribimos aquí apenas haya cupo.", hace(3.5)),
    ],
  };
  const hiloCerrado: HiloDemo = {
    id: idDemo("hilo:cerrado"),
    reclamoId: reclamoCompletado.id,
    casoId: casoCerrado.id,
    estado: "CERRADA",
    creadaEn: hace(25),
    expiraEn: new Date(ahora.getTime() + DIAS_VIDA_HILO_DEMO * DIA_MS),
    cerradaEn: hace(4),
    motivoCierre: `${PREFIJO_EJEMPLO} Necesidad resuelta`,
    mensajes: [
      mensaje("cerrado:0", "ORG", "Llevamos los alimentos esta tarde. ¿Hay alguien en casa de 3 a 5?", hace(24)),
      mensaje("cerrado:1", "VICTIMA", "Sí, aquí estaremos. Gracias.", hace(23)),
    ],
  };
  return { reclamos: [reclamoActivo, reclamoCompletado], hilos: [hiloAbierto, hiloCerrado] };
}

/** Construye TODO el contenido del demo para el instante `ahora`. Pura y determinista. */
export function construirDatosDemo(ahora: Date): DatosDemo {
  const casos: CasoDemo[] = [];
  const items: ItemDemo[] = [];
  let indiceGlobal = 0;

  for (const mpio of MUNICIPIOS_DEMO) {
    for (let k = 0; k < mpio.casos; k++) {
      const clave = `${mpio.codDane}:${k}`;
      const plantilla =
        clave === CLAVE_CASO_RECORRIDO ? plantillaRecorrido()
        : clave === CLAVE_CASO_HILO_CERRADO ? plantillaHiloCerrado()
        : escogerPlantilla(indiceGlobal, k);
      const construido = construirCaso(clave, mpio, indiceGlobal, plantilla, ahora);
      casos.push(construido.caso);
      items.push(...construido.items);
      indiceGlobal++;
    }
  }

  const casoRecorrido = casos.find((c) => c.id === idDemo(`caso:${CLAVE_CASO_RECORRIDO}`))!;
  const casoCerrado = casos.find((c) => c.id === idDemo(`caso:${CLAVE_CASO_HILO_CERRADO}`))!;
  const itemRecorrido = items.find((i) => i.casoId === casoRecorrido.id)!;
  const itemCerrado = items.find((i) => i.casoId === casoCerrado.id)!;
  const { reclamos, hilos } = construirHilos(casoRecorrido, itemRecorrido, casoCerrado, itemCerrado, ahora);

  return { casos, items, reclamos, hilos, casoRecorridoId: casoRecorrido.id };
}
