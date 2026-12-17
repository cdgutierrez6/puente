/**
 * Incendio forestal, Colombia: consejos en BORRADOR (10b §3.4).
 *
 * Pendiente de M3a: 13 define `INCENDIO_FORESTAL` como tipo propio y conserva `INCENDIO`. Hoy la
 * amenaza es `INCENDIO`, el único valor que existe en `TIPOS_INCIDENTE`.
 *
 * Fuera a propósito: la distancia de despeje de Ready.gov (cifra de EE. UU., 10b dice no publicarla).
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const base = { prefijo: "incendio", amenaza: "INCENDIO" } as const;

export const CONSEJOS_INCENDIO_FORESTAL_CO = [
  consejoBorrador({
    ...base,
    fase: "antes",
    slug: "no-hacer-fogatas-ni-quemas",
    prioridad: "SEGURIDAD",
    orden: 1,
    es: "No hagas fogatas ni quemas. No tires cigarrillos ni fósforos encendidos. Si ves humo, repórtalo a las autoridades.",
    certeza: "D",
    dependePais: true,
    fuentes: [],
    notaConflicto:
      "SIN FUENTE ABIERTA. 10b lo apoya solo en la circular UNGRD 085 de sept-2026 (S-01), vista en un resumen de buscador. 10b le dio certeza B; aquí queda D porque no hay fuente registrada y el resolver exige una. Sube de nivel cuando una persona abra la circular y se registre en `fuentes.ts`.",
  }),
  consejoBorrador({
    ...base,
    fase: "antes",
    slug: "despejar-material-combustible",
    prioridad: "COMODIDAD",
    orden: 2,
    es: "Despeja el material que se quema fácil junto a tu vivienda: hojas secas, ramas y leña.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.READY_INCENDIOS)],
    notaConflicto: "Ready.gov da una distancia en pies; es cifra de EE. UU. y no se publica.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "evacuar-ya",
    prioridad: "VIDA",
    orden: 1,
    es: "Si la autoridad ordena evacuar o ves el fuego acercarse, sal ya. El fuego puede ir más rápido que el aviso.",
    certeza: "A",
    fuentes: [ref(F.READY_INCENDIOS), ref(F.IFRC_PAPE)],
    reemplazaA: "global.incendio.durante.evacuar-ya",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "salir-temprano-con-ninos-y-animales",
    prioridad: "VIDA",
    orden: 2,
    es: "Sal temprano con niños, personas mayores y animales. Deja el vehículo apuntando hacia la salida.",
    certeza: "B",
    fuentes: [ref(F.IFRC_PAPE)],
    reemplazaA: "global.incendio.durante.salir-temprano-con-ninos-y-animales",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "humo",
    prioridad: "VIDA",
    orden: 3,
    es: "Si hay humo, usa una mascarilla de alta filtración (tipo N noventa y cinco) si tienes. Encierra a tu familia en una habitación sellada y limita el tiempo afuera.",
    certeza: "A",
    fuentes: [ref(F.READY_INCENDIOS)],
    notaConflicto: "Fuente de EE. UU. sin contraparte colombiana: por la escala de 10b es B en la práctica.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "quedar-atrapado-por-el-fuego",
    prioridad: "VIDA",
    orden: 4,
    es: "Si quedas atrapado por el fuego: llama al {NUMERO_EMERGENCIA}, di tu ubicación exacta y enciende las luces para que te vean. La ayuda puede tardar o no llegar.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.READY_INCENDIOS)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "ultimo-recurso-claro-de-rocas",
    prioridad: "VIDA",
    orden: 5,
    es: "Último recurso, sin agua cerca: busca un claro de rocas, acuéstate boca abajo, cúbrete con tierra y respira cerca del suelo.",
    certeza: "C",
    fuentes: [ref(F.IFRC_PAPE)],
    notaConflicto:
      "Solo la IFRC lo dice, sin contraparte, y depende mucho del contexto. Certeza C: no se publica sin experto en incendios.",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "no-regresar-ceniza-y-brasas",
    prioridad: "SEGURIDAD",
    orden: 1,
    es: "No regreses hasta que lo autoricen. Cuidado con la ceniza caliente y las brasas ocultas: pueden reencender el fuego.",
    certeza: "A",
    fuentes: [ref(F.READY_INCENDIOS)],
  }),
];
