/**
 * Consejos para la PERSONA ATRAPADA o ENCERRADA (fase "atrapado", modo A del SOS). T10.9; 09 §8.1.
 *
 * ESTADO REAL (léelo antes de tocar nada):
 *  - Solo 5 consejos son `publicada_provisional`: la "tarjeta mínima" aprobada en D-13-3, con
 *    texto de la guía UNGRD (nov-2024, págs. 40-41). Se muestran rotulados "sin firma de experto".
 *  - TODO lo demás es `borrador` y NO se renderiza (la puerta es `resolverConsejos`). Sin firma de
 *    una persona no hay publicación: así lo exige el plan, y está probado en `__tests__`.
 *  - Los consejos sin fuente son PROPUESTA de diseño: lo dice su `notaConflicto`. No se inventa fuente.
 *
 * Una sola fuente de verdad (juez 14, hallazgo a.1): el texto de "atrapado" es el de 09. La frase de
 * 10b §4.1 "moverte puede derrumbar más" queda DESCARTADA y en la lista negra (ver
 * `FRASES_INMOVILIDAD_PROHIBIDAS`). El "no te muevas" absoluto tampoco entra: no está en la guía UNGRD.
 *
 * Las fuentes se consultaron en el informe 09 (2026-12-15); T10.9 NO las reabrió. El job de enlaces
 * (invariante 10) y la revisión humana siguen pendientes.
 *
 * INTEGRACIÓN (la hace quien dueña `resolver.ts` y `fuentes.ts`): añadir `...CONSEJOS_ATRAPADO` y
 * `...CONSEJOS_AYUDAR_A_ATRAPADO` a `CONSEJOS_REGISTRADOS`, y `...FUENTES_ATRAPADO` a `FUENTES`.
 */
import type {
  Amenaza,
  Bloqueo,
  Certeza,
  Consejo,
  EstadoConsejo,
  FaseConsejo,
  Fuente,
  FuenteRef,
  Prioridad,
} from "../../tipos";

/** Fecha en que se redactaron los textos; la revisión de VIDA vence 6 meses después (10b §6.2). */
export const FECHA_REDACCION = "2026-12-15";
export const FECHA_PROXIMA_REVISION = "2027-06-15";

// ── Fuentes (todas de la lista blanca; consultadas por el informe 09/10b, no reabiertas) ──────

export const FUENTES_ATRAPADO: readonly Fuente[] = [
  {
    id: "F-UNGRD-01",
    entidad: "UNGRD",
    titulo: "Guía de preparativos ante sismo (1.ª ed., noviembre de 2024), págs. 40-43",
    // https del portal institucional. El repositorio (http) es otra copia del mismo PDF (09 F1).
    url: "https://portal.gestiondelriesgo.gov.co/Documents/Guias/Guia-sismos-digital-f%20(5)%20(2).pdf",
    tipo: "primaria",
    paisEmisor: "CO",
    fechaDocumento: "2024-11-01",
    fechaConsulta: FECHA_REDACCION,
  },
  {
    id: "F-READY-SISMO",
    entidad: "Ready.gov (FEMA)",
    titulo: "Earthquakes: después de un sismo",
    url: "https://www.ready.gov/earthquakes",
    tipo: "primaria",
    paisEmisor: "US",
    fechaConsulta: FECHA_REDACCION,
  },
  {
    id: "F-READY-INUND",
    entidad: "Ready.gov (FEMA)",
    titulo: "Floods: en un edificio y en un vehículo",
    url: "https://www.ready.gov/floods",
    tipo: "primaria",
    paisEmisor: "US",
    fechaConsulta: FECHA_REDACCION,
  },
  {
    id: "F-CDC-01",
    entidad: "CDC",
    titulo: "Stay safe after an earthquake",
    url: "https://www.cdc.gov/earthquakes/safety/stay-safe-after-an-earthquake.html",
    tipo: "primaria",
    paisEmisor: "US",
    fechaConsulta: FECHA_REDACCION,
  },
  {
    id: "F-IFRC-01",
    entidad: "IFRC",
    titulo: "Mensajes clave de educación pública, cap. 13: terremotos",
    url: "https://www.ifrc.org/sites/default/files/2021-06/13-EARTHQUAKE-HR.pdf",
    tipo: "primaria",
    paisEmisor: "CH",
    fechaConsulta: FECHA_REDACCION,
  },
  {
    id: "F-IFRC-02",
    entidad: "IFRC",
    titulo: "Mensajes clave de educación pública, cap. 14: deslizamientos",
    url: "https://www.ifrc.org/sites/default/files/2021-06/14-LANDSLIDE-HR.pdf",
    tipo: "primaria",
    paisEmisor: "CH",
    fechaConsulta: FECHA_REDACCION,
  },
];

const UNGRD = (fragmento: string): FuenteRef => ({ fuenteId: "F-UNGRD-01", fragmento });

// ── Constructor: una sola forma de declarar un consejo, con defaults conservadores ────────

export interface DefinicionConsejo {
  id: string;
  orden: number;
  texto: string;
  textoCorto?: string;
  fase?: FaseConsejo;
  amenaza?: Amenaza;
  prioridad?: Prioridad;
  /** "global" cuando la fuente es de otro país: la UI avisa que no es oficial de Colombia. */
  pais?: string;
  fuentes?: FuenteRef[];
  certeza?: Certeza;
  bloqueos?: Bloqueo[];
  estado?: EstadoConsejo;
  /** Obligatoria si no hay fuente ("PROPUESTA: ...") o si hay conflicto entre fuentes. */
  nota?: string;
}

/**
 * Defaults a propósito conservadores: `borrador` (no se muestra) y sin bloqueos. Para publicar hay
 * que ESCRIBIR `estado`, nunca se publica por omisión.
 */
export function definirConsejo(d: DefinicionConsejo): Consejo {
  const pais = d.pais ?? "CO";
  return {
    id: d.id,
    amenaza: d.amenaza ?? "SISMO",
    fase: d.fase ?? "atrapado",
    prioridad: d.prioridad ?? "VIDA",
    orden: d.orden,
    ambito: { pais },
    texto: { es: d.texto },
    ...(d.textoCorto ? { textoCorto: { es: d.textoCorto } } : {}),
    fuentes: d.fuentes ?? [],
    certeza: d.certeza ?? "B",
    dependePais: true,
    bloqueos: d.bloqueos ?? [],
    ...(d.nota ? { notaConflicto: d.nota } : {}),
    version: 1,
    estado: d.estado ?? "borrador",
    vigenteDesde: FECHA_REDACCION,
    proximaRevision: FECHA_PROXIMA_REVISION,
  };
}

/** Los 5 ids de la tarjeta mínima (D-13-3), en el orden en que se leen. */
export const IDS_TARJETA_MINIMA = [
  "sismo.atrapado.calma",
  "sismo.atrapado.cubrir-boca",
  "sismo.atrapado.sin-fuego",
  "sismo.atrapado.silbato-metal",
  "sismo.atrapado.mensaje-texto",
] as const;

/**
 * Tarjeta mínima: únicas líneas `publicada_provisional`. Cada una está en la guía UNGRD (págs. 40-41
 * según 09 §3); no se añade nada que venga de otra fuente. Quedó FUERA de la tarjeta, aunque D-13-3
 * la mencionaba, la frase "tres veces cada pocos minutos": ese patrón es de la Cruz Roja
 * Americana, no de la UNGRD (ver `sismo.atrapado.golpes-tres-veces`).
 */
const TARJETA_MINIMA: Consejo[] = [
  definirConsejo({
    id: "sismo.atrapado.calma",
    orden: 1,
    texto: "Mantén la calma y respira despacio.",
    textoCorto: "Mantén la calma y respira despacio.",
    estado: "publicada_provisional",
    certeza: "A",
    fuentes: [UNGRD("Calma y respiración lenta (09 §3 #1, puntos 1 y 6 de la guía)")],
  }),
  definirConsejo({
    id: "sismo.atrapado.cubrir-boca",
    orden: 2,
    texto: "Cúbrete la boca y la nariz con tela o ropa para no respirar polvo.",
    textoCorto: "Cúbrete boca y nariz con tela.",
    estado: "publicada_provisional",
    certeza: "A",
    fuentes: [UNGRD("Cubrirse boca y nariz (09 §3 #2)")],
  }),
  definirConsejo({
    id: "sismo.atrapado.sin-fuego",
    orden: 3,
    texto: "No enciendas fósforos, encendedores ni interruptores: puede haber gas.",
    textoCorto: "No enciendas fuego ni interruptores: puede haber gas.",
    estado: "publicada_provisional",
    certeza: "A",
    fuentes: [UNGRD("No encender fuego ni conectar aparatos (09 §3 #3, punto 6 de la guía)")],
  }),
  definirConsejo({
    id: "sismo.atrapado.silbato-metal",
    orden: 4,
    texto: "Usa un silbato o golpea algo de metal para que te oigan. Evita gritar.",
    textoCorto: "Usa un silbato o golpea metal; evita gritar.",
    estado: "publicada_provisional",
    certeza: "A",
    fuentes: [UNGRD("Silbato y elementos metálicos; evitar gritar (09 §3 #4-#6). El juez 14 no pudo corroborar 'evita gritar' en la guía: verificar al abrirla")],
    nota: "Verificar contra el PDF que 'evita gritar' esté en la guía UNGRD (juez 14, §e); si no está, esta línea sale de la tarjeta.",
  }),
  definirConsejo({
    id: "sismo.atrapado.mensaje-texto",
    orden: 5,
    texto: "Si tienes señal, avisa por mensaje de texto.",
    textoCorto: "Si tienes señal, avisa por mensaje de texto.",
    estado: "publicada_provisional",
    certeza: "A",
    fuentes: [UNGRD("Comunicarse por mensaje de texto (09 §3 #8, punto 8 de la guía, pág. 40)")],
    nota:
      "Conflicto con el gas (09 C1): la IFRC dice no usar el teléfono si hay fuga. Se resuelve con el texto más conservador en `sismo.atrapado.aviso-gas` (borrador). Hasta que lo firme un experto, la UI NO debe presentar el mensaje de texto como obligatorio.",
  }),
];

/** Todo lo que sigue es BORRADOR o está BLOQUEADO: existe para la revisión, no para mostrarse. */
const EN_REVISION: Consejo[] = [
  definirConsejo({
    id: "sismo.atrapado.aviso-gas",
    orden: 6,
    texto: "Si hueles gas, no uses llamas ni interruptores. Si puedes, avisa desde otro lugar seguro.",
    textoCorto: "Si hueles gas: sin llamas ni interruptores; avisa desde otro lugar seguro.",
    pais: "global",
    fuentes: [
      { fuenteId: "F-IFRC-01", fragmento: "No usar interruptor, aparato ni teléfono con peligro de fuga de gas; evacuar (09 C1)" },
      { fuenteId: "F-CDC-01", fragmento: "Gas y chispas (09 §3 #3)" },
    ],
    nota:
      "CONFLICTO C1 (juez 14, a.3): CDC/Ready/UNGRD piden mandar un texto; IFRC dice no usar el teléfono si hay fuga. Se escribe el texto MÁS CONSERVADOR: nada de llamas ni interruptores y avisar desde otro sitio seguro ('si puedes': quien está atrapado no puede evacuar). Requiere experto USAR/Bomberos (09 P3) antes de publicarse.",
  }),
  definirConsejo({
    id: "sismo.atrapado.golpes-tres-veces",
    orden: 7,
    texto:
      "Golpea fuerte tres veces cada pocos minutos. Si oyes a los equipos de rescate, sigue sus indicaciones y haz silencio cuando te lo pidan.",
    textoCorto: "Golpea tres veces cada pocos minutos; si oyes a los equipos, haz silencio.",
    fuentes: [UNGRD("Solo respalda golpear elementos metálicos; NO trae 'tres veces' ni 'cada pocos minutos'")],
    nota:
      "'Tres veces cada pocos minutos' es de la Cruz Roja Americana (09 F2, redcross.org: fuera de la lista blanca; el juez solo la confirmó por extracto). La condición de parada (juez 14, a.5; 09 F12 y C-A6) es PROPUESTA. 'Pocos minutos' no tiene cifra en la fuente: no se inventa una. Validar con USAR COL/Bomberos (09 P7).",
  }),
  definirConsejo({
    id: "sismo.atrapado.silencio-entre-golpes",
    orden: 8,
    texto: "Entre golpe y golpe, haz silencio y escucha por si oyes voces o máquinas.",
    textoCorto: "Entre golpes, haz silencio y escucha.",
    nota: "PROPUESTA derivada de la guía UNGRD (punto 4), la Cruz Roja Americana y 09 F12 (C-A6). Sin fuente directa.",
  }),
  definirConsejo({
    id: "sismo.atrapado.linterna",
    orden: 9,
    texto: "Si tienes linterna, úsala en vez de velas o fósforos.",
    textoCorto: "Si tienes linterna, úsala; no uses velas.",
    fuentes: [UNGRD("Linterna o láser para que los equipos vean (09 §3 #7)")],
  }),
  definirConsejo({
    id: "sismo.atrapado.presion-herida",
    orden: 10,
    texto: "Si sangras, presiona la herida con un pedazo de tela o ropa.",
    textoCorto: "Si sangras, presiona la herida con tela.",
    fuentes: [UNGRD("Presión directa sobre una hemorragia (09 §3 #9, punto 3)")],
    nota: "Solo presión directa. El torniquete NO se enseña (09 C4; decisión médica pendiente).",
  }),
  definirConsejo({
    id: "sismo.atrapado.movimiento-lento",
    orden: 11,
    texto: "Si tienes que moverte, hazlo despacio y sin levantar polvo.",
    textoCorto: "Si debes moverte, hazlo despacio y sin levantar polvo.",
    bloqueos: ["MEDICO"],
    pais: "global",
    fuentes: [{ fuenteId: "F-READY-SISMO", fragmento: "No moverse ni levantar polvo (09 §3 #11 cita a CT Prepares; esa fuente no está en la lista blanca)" }],
    nota:
      "BLOQUEADO-MED (09 C-A9, R-9, M1). DESCARTADO a propósito: el 'no te muevas' absoluto y 'moverte puede derrumbar más' de 10b §4.1 (juez 14, a.1): no están en la guía UNGRD y pueden empeorar la situación. Una sola fuente de verdad: 09.",
  }),
  definirConsejo({
    id: "sismo.atrapado.encerrado-sin-armarios",
    orden: 12,
    texto: "Si estás encerrado, no abras armarios y no inventes salidas peligrosas.",
    textoCorto: "Encerrado: no abras armarios ni inventes salidas peligrosas.",
    fuentes: [UNGRD("Caso 'encerrado pero no atrapado': armarios y vías de evacuación (09 §3 #10, puntos 2-4)")],
    nota: "Es la segunda mitad de 09 C-A9, que sí tiene fuente directa: se separó de la parte médica para no perderla (REGLA #6.0).",
  }),
  definirConsejo({
    id: "sismo.atrapado.llamar-y-texto",
    orden: 13,
    texto: "Si hay riesgo para tu vida, llama al {NUMERO_EMERGENCIA}. Si no entra la llamada, prueba con un mensaje de texto.",
    textoCorto: "Riesgo para tu vida: llama al {NUMERO_EMERGENCIA}; si no entra, un mensaje.",
    fuentes: [UNGRD("Texto antes que llamada; llamar solo si es necesario (09 §3 #8, C2)")],
    nota:
      "'Llamar primero' es DECISIÓN DE DISEÑO (juez 14, a.2): la guía pide texto y llamar solo si es necesario; Puente trata al atrapado como 'necesario'. Registrada como decisión, no como cita.",
  }),
  definirConsejo({
    id: "sismo.atrapado.vehiculo-escombros",
    orden: 14,
    texto: "Si estás en un carro bajo escombros, usa la bocina, el silbato o golpea metal. Evita gritar.",
    textoCorto: "En un carro bajo escombros: bocina, silbato o golpes en metal.",
    fuentes: [UNGRD("Vehículo atrapado entre escombros, pág. 41 (09 §3.1)")],
  }),
  definirConsejo({
    id: "inundacion.atrapado.vehiculo-agua",
    amenaza: "INUNDACION",
    orden: 1,
    texto: "Si tu carro está en agua que se mueve rápido, quédate dentro; si el agua sube dentro, sube al techo.",
    bloqueos: ["EXPERTO_ACUATICO"],
    pais: "global",
    certeza: "C",
    fuentes: [{ fuenteId: "F-READY-INUND", fragmento: "Vehículo en agua rápida (09 §3.1 E5)" }],
    nota: "BLOQUEADO-EXP (09 C6, juez 14 a.4): la prensa dice salir ya; solo hay una fuente primaria. La UI muestra SOLO 'llama al número local' (ver `chips.ts`).",
  }),
  definirConsejo({
    id: "inundacion.atrapado.edificio-piso-alto",
    amenaza: "INUNDACION",
    orden: 2,
    texto: "Si el agua sube en un edificio, sube al piso más alto. No te metas en un ático cerrado. Al techo solo si es necesario, y allí haz señales.",
    pais: "global",
    fuentes: [{ fuenteId: "F-READY-INUND", fragmento: "Inundación en edificio (09 §3.1 E4)" }],
    nota: "Fuente de EE. UU.; la UI debe decir 'Fuente: Ready.gov (FEMA)' y que no es guía oficial de Colombia (09 C-A12).",
  }),
  definirConsejo({
    id: "sismo.atrapado.bateria",
    orden: 15,
    prioridad: "SEGURIDAD",
    texto: "Baja el brillo y cierra las apps que no uses para cuidar la batería. No cortes la señal del teléfono: la necesitas para mensajes y llamadas.",
    nota:
      "PROPUESTA (09 C-A17). Fuente DOE (energy.gov) no está en la lista blanca. Reescrita: el texto original nombraba el modo avión y la lista negra de 09 §8.3 lo prohíbe.",
  }),
];

export const CONSEJOS_ATRAPADO: readonly Consejo[] = [...TARJETA_MINIMA, ...EN_REVISION];

/**
 * Frases de inmovilidad absoluta, prohibidas en los consejos de la persona ATRAPADA (juez 14, a.1).
 * Complementa `FRASES_PROHIBIDAS` (tipos.ts); cuando su dueño la absorba, esta constante se retira.
 */
export const FRASES_INMOVILIDAD_PROHIBIDAS: ReadonlyArray<{ patron: RegExp; razon: string }> = [
  { patron: /no\s+(te\s+)?mu[eé]vas|no\s+se\s+mueva|no\s+te\s+desplaces/iu, razon: "inmovilidad absoluta" },
  { patron: /moverte\s+puede\s+(derrumbar|empeorar)|moverse\s+puede\s+(derrumbar|empeorar)/iu, razon: "10b §4.1 descartada" },
  { patron: /(qu[eé]date|permanece|mantente)\s+(quiet[oa]|inm[oó]vil|sin\s+moverte)/iu, razon: "inmovilidad absoluta" },
];
