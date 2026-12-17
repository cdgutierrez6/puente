/**
 * Sismo, Colombia: consejos en BORRADOR (T10.14; fuente de diseño: 10b §3.1).
 * Ninguno se muestra hasta que personas lo firmen (ver `../../revisiones.ts`).
 *
 * Decisiones de contenido que NO deben deshacerse "por mejorar el texto":
 *  - NO hay consejo de "agacharse bajo una mesa". 10b §3.1 #1 lo proponía ("solo si es robusta"),
 *    pero la prensa atribuye a la UNGRD lo contrario para concreto y ladrillo (NO VERIFICADO; juez 14
 *    (a)6). Hasta abrir la guía UNGRD, el texto dice solo lo que el SGC sostiene: proteger la cabeza.
 *  - "Salir o quedarse" según el tipo de construcción es certeza C (X-1): queda en borrador.
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const base = { prefijo: "sismo", amenaza: "SISMO" } as const;

export const CONSEJOS_SISMO_CO = [
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "proteger-sin-correr",
    prioridad: "VIDA",
    orden: 1,
    es: "Protégete donde estés y no corras mientras se mueve. Cúbrete la cabeza y el cuello con los brazos. Si no sabes cómo es tu edificio, protégete y sal cuando pare.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.SGC_SISMO), ref(F.READY_TERREMOTOS), ref(F.IFRC_PAPE)],
    notaConflicto:
      "10b proponía 'bajo una mesa solo si es robusta' (A-). Se omite: la prensa atribuye a la UNGRD lo contrario para concreto y ladrillo (NO VERIFICADO). Abrir la guía UNGRD antes de añadir cualquier mueble. Certeza B, no A: la fuente colombiana (SGC) solo dice proteger la cabeza con los brazos.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "salir-si-construccion-informal",
    prioridad: "VIDA",
    orden: 2,
    es: "Si vives en una casa de construcción informal o de adobe con techo pesado y puedes salir en segundos, sal de inmediato. Mira qué cae a tu paso.",
    certeza: "C",
    dependePais: true,
    condiciones: { construccion: "informal" },
    fuentes: [ref(F.SGC_SISMO), ref(F.IFRC_PAPE)],
    notaConflicto:
      "X-1 de 10b: Ready.gov dice 'quédate dentro, no corras'; el SGC y la IFRC dicen 'sal de inmediato' en construcción informal. La IFRC además escribe 'lightweight roofs pose little danger' en la misma nota. Depende de que la persona clasifique su propia construcción. Lo cierra un ingeniero estructural, no un redactor (D-2).",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "sin-ascensor-ni-marco",
    prioridad: "VIDA",
    orden: 3,
    es: "No uses el ascensor. No te pares en el marco de una puerta: por sí solo no es un lugar seguro.",
    certeza: "A",
    fuentes: [ref(F.SGC_SISMO), ref(F.IFRC_PAPE)],
    reemplazaA: "global.sismo.durante.sin-ascensor-ni-marco",
    notaConflicto: "No se menciona el 'triángulo de la vida': no hay fuente primaria (X-2).",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "en-la-cama",
    prioridad: "VIDA",
    orden: 4,
    es: "Si estás en la cama, quédate ahí. Protégete la cabeza y el cuello con una almohada o con los brazos.",
    certeza: "A",
    fuentes: [ref(F.SGC_SISMO), ref(F.READY_TERREMOTOS), ref(F.IFRC_PAPE)],
    reemplazaA: "global.sismo.durante.en-la-cama",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "afuera-o-en-carro",
    prioridad: "VIDA",
    orden: 5,
    es: "Si estás afuera, ve a un espacio abierto lejos de edificios, postes, cables y árboles. En carro, reduce la marcha y para lejos de postes y cables, nunca sobre un puente. En un túnel, ponte en un nicho y quédate dentro.",
    certeza: "A",
    dependePais: true,
    fuentes: [ref(F.SGC_SISMO), ref(F.IFRC_PAPE)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "costa-subir-al-terminar",
    prioridad: "VIDA",
    orden: 6,
    es: "Si estás en la costa y el temblor fue tan fuerte que no podías mantenerte de pie, o fue muy largo: al terminar, sube a zona alta, lejos del mar y de los ríos. No esperes aviso.",
    certeza: "A",
    dependePais: true,
    condiciones: { costa: true },
    fuentes: [ref(F.SGC_SISMO), ref(F.SGC_TSUNAMI), ref(F.IFRC_PAPE)],
    notaConflicto:
      "10b también cita DIMAR (P-14), cuyo dominio no está en la lista blanca; se citan SGC e IFRC. Sin cifras de altura ni distancia (X-5).",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "replicas-y-edificios-danados",
    prioridad: "VIDA",
    orden: 1,
    es: "Espera réplicas: protégete de nuevo como durante el temblor. No regreses a un edificio dañado hasta que personal competente lo revise. Usa las escaleras.",
    certeza: "A",
    fuentes: [ref(F.SGC_SISMO), ref(F.IFRC_PAPE)],
    reemplazaA: "global.sismo.despues.replicas",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "gas-y-cables",
    prioridad: "VIDA",
    orden: 2,
    es: "Si hay olor a gas: no enciendas fósforos ni toques interruptores. Ventila si es seguro, sal y avisa a Bomberos desde afuera. No toques cables caídos.",
    certeza: "A",
    fuentes: [ref(F.SGC_SISMO), ref(F.IFRC_PAPE)],
    reemplazaA: "global.sismo.despues.gas-y-cables",
    notaConflicto:
      "Avisar 'desde afuera' resuelve el choque gas contra teléfono solo si la persona ya salió; el aviso para quien está atrapado lo decide la fase atrapado (T10.9).",
  }),
];
