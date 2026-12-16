/**
 * Inundación, creciente súbita y avenida torrencial, Colombia: consejos en BORRADOR (10b §3.2).
 *
 * "Avalancha" es como se dice en la calle a una avenida torrencial: el buscador debe aceptarla
 * (observación de 10b, NO VERIFICADO en fuente primaria).
 *
 * Pendiente de M3a: `AVENIDA_TORRENCIAL` será un tipo propio que comparta esta guía (13: `aplicaA[]`).
 * Mientras tanto la amenaza es `INUNDACION`.
 *
 * Los dos consejos de vehículo (`vehiculo-en-agua`, `vehiculo-arrastrado`) son los bloqueados X-3 y
 * X-4: las fuentes se contradicen y NO llevan ninguna cifra. Están en borrador para que el hueco
 * sea visible, no para publicarse.
 */
import { ID_FUENTE as F, ref } from "../global/fuentes-guias";
import { consejoBorrador } from "../global/constructor";

const base = { prefijo: "inundacion", amenaza: "INUNDACION" } as const;

export const CONSEJOS_INUNDACION_CO = [
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "evacuar-ya",
    prioridad: "VIDA",
    orden: 1,
    es: "Si te dicen que evacúes, sal ya. No esperes a ver subir el agua: una avenida torrencial llega sin tiempo.",
    certeza: "A",
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.inundacion.durante.evacuar-ya",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "senales-rio-arriba",
    prioridad: "VIDA",
    orden: 2,
    es: "Si oyes un ruido fuerte río arriba, el caudal cambia de golpe o el agua pasa de clara a lodosa: aléjate del cauce hacia terreno alto. No sigas la corriente.",
    certeza: "B",
    dependePais: true,
    fuentes: [ref(F.IFRC_CORRIMIENTOS)],
    notaConflicto: "10b cita además una página municipal de Cali (S-06) que no se abrió; no se usa.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-caminar-en-agua-en-movimiento",
    prioridad: "VIDA",
    orden: 3,
    es: "No camines ni nades por agua en movimiento. Bastan seis pulgadas, unos quince centímetros, para tumbar a un adulto.",
    certeza: "A",
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.inundacion.durante.no-caminar-en-agua-en-movimiento",
    notaConflicto: "Solo la cifra para PERSONAS: Ready.gov e IFRC coinciden. La de vehículos está bloqueada (X-4).",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "subir-al-piso-alto",
    prioridad: "VIDA",
    orden: 4,
    es: "Si el agua entra y no pudiste salir, sube al piso más alto. Sube al techo solo si no hay otra opción, y pide ayuda. No te encierres en un ático.",
    certeza: "A",
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.inundacion.durante.subir-al-piso-alto",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-cruzar-puentes",
    prioridad: "VIDA",
    orden: 5,
    es: "No cruces puentes sobre agua rápida. No pases las barreras.",
    certeza: "B",
    fuentes: [ref(F.READY_INUNDACIONES)],
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "no-tocar-electricidad",
    prioridad: "VIDA",
    orden: 6,
    es: "No toques equipos eléctricos mojados ni nada eléctrico estando en el agua: puede estar electrificada. Corta la luz solo si es seguro hacerlo.",
    certeza: "A",
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    reemplazaA: "global.inundacion.durante.no-tocar-electricidad",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "vehiculo-en-agua",
    prioridad: "VIDA",
    orden: 7,
    es: "No intentes cruzar con un vehículo por agua en movimiento. Si ya quedaste atrapado en el agua, llama al {NUMERO_EMERGENCIA}.",
    certeza: "C",
    bloqueos: ["EXPERTO_ACUATICO"],
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    notaConflicto:
      "X-3: Ready.gov dice 'quédate dentro del carro; si el agua sube dentro, al techo'. La IFRC dice 'abandónalo y sube a terreno alto; si se hunde, abre las ventanas'. El texto solo dice lo común (no cruzar, llamar). Qué hacer DENTRO del vehículo lo decide un experto en rescate acuático.",
  }),
  consejoBorrador({
    ...base,
    fase: "durante",
    slug: "vehiculo-arrastrado",
    prioridad: "VIDA",
    orden: 8,
    es: "Un vehículo puede ser arrastrado por agua en movimiento menos profunda de lo que parece. No cruces con tu vehículo.",
    certeza: "C",
    bloqueos: ["EXPERTO_ACUATICO"],
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    notaConflicto:
      "X-4: Ready.gov dice que treinta centímetros barren un vehículo; la IFRC dice que veinte hacen perder el control y cincuenta arrastran casi todos. SIN CIFRA hasta que un experto elija una (13, bloqueo de cifra de profundidad).",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "no-regresar-ni-meterse-al-agua",
    prioridad: "SEGURIDAD",
    orden: 1,
    es: "No regreses hasta que la autoridad lo diga. El agua de la inundación puede traer químicos, aguas negras y escombros: no te metas.",
    certeza: "B",
    fuentes: [ref(F.READY_INUNDACIONES)],
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "hervir-agua-de-pozos-y-tanques",
    prioridad: "SEGURIDAD",
    orden: 2,
    es: "Si tu pozo o tu tanque se mojó con la inundación, hierve el agua antes de usarla: un minuto, o tres minutos si vives por encima de dos mil metros.",
    certeza: "B",
    fuentes: [ref(F.CDC_AGUA), ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
    notaConflicto:
      "La página del CDC (P-17 de 10b) no fue auditada por el juez 14. Verificar contra OMS/CDC antes de firmar.",
  }),
  consejoBorrador({
    ...base,
    fase: "despues",
    slug: "cuidado-con-serpientes",
    prioridad: "SEGURIDAD",
    orden: 3,
    es: "Revisa con cuidado el interior de tu casa: las serpientes pueden haber entrado con el agua.",
    certeza: "B",
    fuentes: [ref(F.READY_INUNDACIONES), ref(F.IFRC_PAPE)],
  }),
];
