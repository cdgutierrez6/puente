/**
 * Erupción volcánica, Colombia: consejos en BORRADOR (10b §3.5).
 *
 * `ERUPCION_VOLCANICA` todavía NO está en `TIPOS_INCIDENTE` (migración M3a): estos consejos son
 * `ConsejoDeAmenazaFutura` y se promueven al registro cuando el tipo exista.
 *
 * Fuera a propósito: nombres de volcanes y su estado actual (la página de volcanes del SGC dio 403
 * al informe 10b; se enlaza a la fuente, no se copia) y la afirmación de que el esquema de alertas
 * cambió en septiembre de 2023 (solo vista en un resumen de buscador).
 *
 * `ceniza-en-techos` es el consejo con la cifra BLOQUEADA (13, G13): la IFRC da un espesor máximo
 * de ceniza mojada sobre un techo, de una sola fuente. El texto va SIN cifra y la nota lo explica.
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const base = { prefijo: "volcan", amenaza: "ERUPCION_VOLCANICA" } as const;

export const CONSEJOS_VOLCAN_CO = [
  consejoBorrador({
    ...base,
    fase: "antes",
    slug: "conocer-el-estado-de-alerta",
    prioridad: "VIDA",
    orden: 1,
    es: "Conoce el estado de alerta de tu volcán: verde, amarillo, naranja o rojo. Rojo significa erupción y evacuación obligatoria de las zonas de amenaza.",
    certeza: "A",
    dependePais: true,
    fuentes: [ref(F.SGC_VOLCANES)],
    notaConflicto:
      "Sin lista de volcanes ni estados actuales: se enlaza a la página del SGC. 10b dice que el esquema cambió en septiembre de 2023 (resumen de buscador, NO VERIFICADO): no se afirma.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "evacuar-temprano",
    prioridad: "VIDA",
    orden: 1,
    es: "Evacúa temprano y obedece las órdenes, aunque el entorno parezca seguro.",
    certeza: "A",
    fuentes: [ref(F.IFRC_PAPE), ref(F.READY_VOLCANES)],
    reemplazaA: "global.volcan.durante.evacuar-temprano",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "lejos-de-rios-por-los-lahares",
    prioridad: "VIDA",
    orden: 2,
    es: "Aléjate de los ríos y quebradas que nacen del volcán y de las zonas a favor del viento. Un lahar, flujo de lodo, no se cruza ni se esquiva: avisa a otros.",
    certeza: "A",
    fuentes: [ref(F.READY_VOLCANES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.volcan.durante.lejos-de-rios-por-los-lahares",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "ceniza-quedarse-adentro",
    prioridad: "VIDA",
    orden: 3,
    es: "Con ceniza, quédate adentro: cierra puertas y ventanas y apaga los ventiladores. Si sales, usa una mascarilla de alta filtración (tipo N noventa y cinco) o un paño húmedo, gafas sin lentes de contacto y manga larga.",
    certeza: "A",
    fuentes: [ref(F.READY_VOLCANES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.volcan.durante.ceniza-quedarse-adentro",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "ceniza-en-techos",
    prioridad: "VIDA",
    orden: 4,
    es: "La ceniza mojada pesa mucho y puede hundir techos. Si tu techo es plano o de poca pendiente y cae mucha ceniza, no te quedes debajo. No subas a limpiarlo sin cuidado: resbala.",
    certeza: "C",
    fuentes: [ref(F.IFRC_PAPE), ref(F.READY_VOLCANES)],
    notaConflicto:
      "CIFRA BLOQUEADA (13 G13): la IFRC da un espesor máximo de ceniza mojada que aguanta un techo; es de una sola fuente y 10b la dejó con A-. Aquí no se escribe. No añadirla sin que el SGC la confirme.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-conducir-con-ceniza",
    prioridad: "SEGURIDAD",
    orden: 5,
    es: "No conduzcas con ceniza: hay poca visibilidad, las vías resbalan y la ceniza daña los motores.",
    certeza: "A",
    fuentes: [ref(F.READY_VOLCANES), ref(F.IFRC_PAPE)],
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "quedarse-hasta-que-sea-seguro",
    prioridad: "SEGURIDAD",
    orden: 1,
    es: "Quédate donde estás seguro hasta que la autoridad diga que ya se puede volver. Humedece la ceniza antes de barrerla y usa mascarilla.",
    certeza: "A",
    fuentes: [ref(F.IFRC_PAPE), ref(F.READY_VOLCANES)],
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "tapar-tanques",
    prioridad: "COMODIDAD",
    orden: 2,
    es: "Tapa los tanques de agua y deja que la ceniza se asiente antes de usar el agua.",
    certeza: "B",
    fuentes: [ref(F.IFRC_PAPE)],
  }),
];
