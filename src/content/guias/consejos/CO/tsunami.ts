/**
 * Tsunami, Colombia (Pacífico): consejos en BORRADOR (10b §3.6).
 *
 * `TSUNAMI` todavía NO está en `TIPOS_INCIDENTE` (lo añade la migración M3a). Por eso estos consejos
 * son `ConsejoDeAmenazaFutura<"TSUNAMI">` y NO entran al registro hasta que el tipo exista
 * (`../global/registro-borrador.ts` los promueve solos en ese momento).
 *
 * Ámbito: el SGC (P-15) dice que el riesgo histórico es del Pacífico. Se usan códigos DANE de
 * DEPARTAMENTO (Nariño 52, Cauca 19, Valle del Cauca 76, Chocó 27) porque no hay una lista de
 * municipios costeros verificada. Sobre-cubre (incluye municipios del interior): precisarla con
 * códigos de municipio es DECISION PENDIENTE antes de publicar.
 *
 * Fuera a propósito:
 *  - Las cifras de altura y distancia (X-5: IFRC y Ready.gov no coinciden).
 *  - La regla de volver tras dos horas de la IFRC (X-6: se descarta).
 *  - Los estados oficiales de la DIMAR (10b #7): su única fuente es DIMAR (P-14) y ese dominio no
 *    está en la lista blanca. Se añaden cuando se decida añadir `dimar.mil.co`.
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const REGIONES_PACIFICO: string[] = ["52", "19", "76", "27"];
const base = { prefijo: "tsunami", amenaza: "TSUNAMI", regiones: REGIONES_PACIFICO } as const;

const NOTA_SIN_DIMAR =
  "La fuente primaria colombiana del protocolo (DIMAR, P-14) no está en la lista blanca; 10b daba A con ella. Con SGC, Ready.gov e IFRC queda B hasta decidir añadir el dominio.";

export const CONSEJOS_TSUNAMI_CO = [
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "alerta-personal-evacuar-sin-orden",
    prioridad: "VIDA",
    orden: 1,
    es: "Si sientes un temblor muy fuerte o largo que no te deja estar de pie, ves que el mar se retira o sube de golpe, o oyes un ruido fuerte del mar: evacúa ya. No esperes ninguna orden.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.SGC_TSUNAMI), ref(F.READY_TSUNAMIS)],
    notaConflicto: NOTA_SIN_DIMAR,
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "zona-alta-por-la-ruta-del-municipio",
    prioridad: "VIDA",
    orden: 2,
    es: "Ve a una zona alta, o lo más lejos de la costa que puedas, por las rutas y puntos de encuentro de tu municipio.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.SGC_TSUNAMI), ref(F.READY_TSUNAMIS)],
    notaConflicto: NOTA_SIN_DIMAR,
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "rios-y-esteros",
    prioridad: "VIDA",
    orden: 3,
    es: "El tsunami entra por los ríos y esteros, y puede llegar muchos kilómetros adentro. Aléjate también de las desembocaduras.",
    certeza: "B",
    fuentes: [ref(F.IFRC_PAPE)],
    reemplazaA: "global.tsunami.durante.rios-y-esteros",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-es-una-sola-ola",
    prioridad: "VIDA",
    orden: 4,
    es: "No es una sola ola. No regreses tras la primera: espera el aviso oficial de fin.",
    certeza: "B",
    fuentes: [ref(F.IFRC_PAPE), ref(F.READY_TSUNAMIS)],
    reemplazaA: "global.tsunami.durante.no-es-una-sola-ola",
    notaConflicto:
      "X-6: la IFRC también dice que se puede volver tras dos horas sin aviso, y en el mismo texto que las olas siguen por horas. Se descarta la regla de las dos horas. " + NOTA_SIN_DIMAR,
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "en-barco-o-en-puerto",
    prioridad: "VIDA",
    orden: 5,
    es: "En un barco en el mar, ve mar adentro. Si estás en puerto, sal a tierra.",
    certeza: "B",
    fuentes: [ref(F.READY_TSUNAMIS), ref(F.IFRC_PAPE)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "sin-zona-alta-ultimo-recurso",
    prioridad: "VIDA",
    orden: 6,
    es: "Si no alcanzas una zona alta, sube al piso más alto de un edificio resistente, a un techo, a un árbol o a algo que flote. Solo como último recurso.",
    certeza: "C",
    fuentes: [ref(F.IFRC_PAPE)],
    notaConflicto:
      "Solo la IFRC; 'edificio resistente' no está definido y 10b pedía el piso tercero, cifra que aquí no se escribe. Lo cierra un ingeniero estructural.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "altura-y-distancia-minimas",
    prioridad: "VIDA",
    orden: 7,
    es: "Pregunta a la oficina de gestión del riesgo de tu municipio a qué altura y a qué distancia del mar queda tu punto de encuentro.",
    certeza: "C",
    dependePais: true,
    fuentes: [ref(F.IFRC_PAPE), ref(F.READY_TSUNAMIS)],
    notaConflicto:
      "X-5: la IFRC pide treinta metros de altura o tres kilómetros tierra adentro; Ready.gov, cien pies o una milla. NO SE PUBLICA NINGUNA CIFRA: el texto remite a la ruta del municipio.",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "evitar-escombros-y-no-ir-a-mirar",
    prioridad: "SEGURIDAD",
    orden: 1,
    es: "Evita el agua con escombros y los cables caídos. No te acerques a la costa a mirar.",
    certeza: "A",
    fuentes: [ref(F.READY_TSUNAMIS)],
  }),
];
