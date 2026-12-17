/**
 * Deslizamiento, movimiento en masa y flujo de escombros, Colombia: consejos en BORRADOR (10b §3.3).
 *
 * Fuera a propósito: el umbral de lluvia de la IFRC (no está calibrado a Colombia; el SGC y el
 * IDEAM tienen los suyos) y la cita a la UNGRD del "ovillo" (10b la tomó de un buscador, no leída).
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const base = { prefijo: "deslizamiento", amenaza: "DESLIZAMIENTO" } as const;
const FUENTES_PRINCIPALES = [ref(F.READY_DESLIZAMIENTOS), ref(F.IFRC_CORRIMIENTOS), ref(F.CDC_DESLIZAMIENTOS)];

export const CONSEJOS_DESLIZAMIENTO_CO = [
  consejoBorrador({
    ...base,
    fase: "antes",
    slug: "dormir-en-lugar-seguro",
    prioridad: "VIDA",
    orden: 1,
    es: "Con lluvia fuerte en una ladera inestable, muchas muertes ocurren mientras la gente duerme. Si hay señales de peligro, duerme en un lugar seguro.",
    certeza: "B",
    fuentes: [ref(F.READY_DESLIZAMIENTOS)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "flujo-rapido-salir-ya",
    prioridad: "VIDA",
    orden: 1,
    es: "Si el ruido crece, los árboles crujen, las rocas chocan, o el agua pasa de golpe de clara a lodosa o baja de repente: sal ya. No esperes a confirmar.",
    certeza: "A",
    fuentes: FUENTES_PRINCIPALES,
    reemplazaA: "global.deslizamiento.durante.flujo-rapido-salir-ya",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "salir-del-camino",
    prioridad: "VIDA",
    orden: 2,
    es: "Sal del camino del deslizamiento, hacia terreno alto y fuera de su trayectoria. No bajes por el valle. Avisa a tus vecinos.",
    certeza: "A",
    fuentes: FUENTES_PRINCIPALES,
    reemplazaA: "global.deslizamiento.durante.salir-del-camino",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "senales-lentas-en-la-casa",
    prioridad: "VIDA",
    orden: 3,
    es: "Si las puertas o ventanas se atascan, hay grietas nuevas, los muros se separan, los postes o árboles se inclinan, o brota agua donde antes no: avisa a la autoridad. Evacúa si llueve.",
    certeza: "A",
    fuentes: [ref(F.READY_DESLIZAMIENTOS), ref(F.IFRC_CORRIMIENTOS)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-cruzar-vias-con-barro",
    prioridad: "VIDA",
    orden: 4,
    es: "No cruces vías con barro o inundadas, ni puentes si viene un flujo.",
    certeza: "A",
    fuentes: [ref(F.READY_DESLIZAMIENTOS), ref(F.IFRC_CORRIMIENTOS)],
    reemplazaA: "global.deslizamiento.durante.no-cruzar-vias-con-barro",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "hacerse-un-ovillo",
    prioridad: "VIDA",
    orden: 5,
    es: "Si no puedes escapar y estás dentro, hazte un ovillo y protégete la cabeza.",
    certeza: "B",
    fuentes: [ref(F.IFRC_CORRIMIENTOS)],
    reemplazaA: "global.deslizamiento.durante.hacerse-un-ovillo",
    notaConflicto: "10b atribuye esto también a la UNGRD 'según un buscador'; no se cita porque no se leyó.",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "alejarse-y-no-entrar-a-rescatar",
    prioridad: "VIDA",
    orden: 1,
    es: "Aléjate: pueden venir más deslizamientos e inundación. Si hay alguien atrapado, no entres a la zona: indica la ubicación a los rescatistas.",
    certeza: "A",
    fuentes: FUENTES_PRINCIPALES,
    reemplazaA: "global.deslizamiento.despues.alejarse-y-no-entrar-a-rescatar",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "no-volver-hasta-revision",
    prioridad: "SEGURIDAD",
    orden: 2,
    es: "No vuelvas hasta que profesionales revisen los cimientos y el terreno.",
    certeza: "A",
    fuentes: [ref(F.READY_DESLIZAMIENTOS)],
  }),
];
