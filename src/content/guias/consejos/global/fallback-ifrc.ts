/**
 * Consejos GLOBALES de respaldo (T10.14): para un país donde Puente no tiene guía propia.
 *
 * Reglas de este archivo:
 *  - Solo consejos que NO dependen del país y que respalda la IFRC (federación internacional).
 *    Por eso cada uno cita SOLO fuentes de la IFRC: el rótulo es "IFRC, no oficial de tu país".
 *  - `ambito.pais: "global"` hace que el resolver agregue el aviso "no es oficial de tu país".
 *  - Si un país tiene su versión, esta declara `reemplazaA` apuntando aquí y la global se oculta.
 *  - Inglés presente en cada uno: el resolver lo sirve solo si hay firma de idioma-en; si no, cae a
 *    español con aviso. El inglés no tiene revisión nativa.
 *  - Sin dígitos: la regla de números literales del lint de texto los rechaza (ver `../../resolver.ts`).
 *
 * Todos nacen en BORRADOR (ver `constructor.ts`).
 */
import { ID_FUENTE as F, ref } from "./fuentes-guias";
import { consejoBorrador, type EntradaConsejoBorrador } from "./constructor";

type EntradaGlobal<A extends string> = Omit<
  EntradaConsejoBorrador<A>,
  "pais" | "prefijo" | "dependePais" | "fuentes" | "en"
> & { en: string; corrimientos?: boolean };

/** Une los campos comunes de todo consejo global para no repetirlos 17 veces. */
function consejoGlobal<A extends string>(prefijoAmenaza: string, e: EntradaGlobal<A>) {
  const { corrimientos, ...resto } = e;
  return consejoBorrador({
    ...resto,
    prefijo: `global.${prefijoAmenaza}`,
    pais: "global",
    dependePais: false,
    fuentes: [ref(corrimientos ? F.IFRC_CORRIMIENTOS : F.IFRC_PAPE)],
  });
}

export const CONSEJOS_GLOBALES_SISMO = [
  consejoGlobal("sismo", {
    amenaza: "SISMO",
    fase: "durante",
    slug: "sin-ascensor-ni-marco",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "No uses el ascensor. No te pares en el marco de una puerta: por sí solo no es un lugar seguro.",
    en: "Do not use the elevator. Do not stand in a doorway: by itself it is not a safe place.",
  }),
  consejoGlobal("sismo", {
    amenaza: "SISMO",
    fase: "durante",
    slug: "en-la-cama",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "Si estás en la cama, quédate ahí. Protégete la cabeza y el cuello con una almohada o con los brazos.",
    en: "If you are in bed, stay there. Protect your head and neck with a pillow or your arms.",
  }),
  consejoGlobal("sismo", {
    amenaza: "SISMO",
    fase: "despues",
    slug: "replicas",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "Espera réplicas: protégete de nuevo como durante el temblor. No regreses a un edificio dañado hasta que personal competente lo revise.",
    en: "Expect aftershocks: protect yourself again as you did during the quake. Do not go back into a damaged building until qualified people have checked it.",
  }),
  consejoGlobal("sismo", {
    amenaza: "SISMO",
    fase: "despues",
    slug: "gas-y-cables",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "Si hay olor a gas: no enciendas fósforos ni toques interruptores. Ventila si es seguro, sal y avisa desde afuera. No toques cables caídos.",
    en: "If you smell gas: do not light matches or touch switches. Ventilate if it is safe, get out and call for help from outside. Do not touch fallen cables.",
  }),
] as const;

export const CONSEJOS_GLOBALES_INUNDACION = [
  consejoGlobal("inundacion", {
    amenaza: "INUNDACION",
    fase: "durante",
    slug: "evacuar-ya",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "Si te dicen que evacúes, sal ya. No esperes a ver subir el agua: una crecida súbita llega sin tiempo.",
    en: "If you are told to evacuate, leave now. Do not wait to see the water rise: a flash flood leaves no time.",
  }),
  consejoGlobal("inundacion", {
    amenaza: "INUNDACION",
    fase: "durante",
    slug: "no-caminar-en-agua-en-movimiento",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "No camines ni nades por agua en movimiento. Bastan seis pulgadas, unos quince centímetros, para tumbar a un adulto.",
    en: "Do not walk or swim in moving water. Six inches, about fifteen centimeters, can knock an adult down.",
  }),
  consejoGlobal("inundacion", {
    amenaza: "INUNDACION",
    fase: "durante",
    slug: "subir-al-piso-alto",
    prioridad: "VIDA",
    orden: 3,
    certeza: "B",
    es: "Si el agua entra y no pudiste salir, sube al piso más alto. Sube al techo solo si no hay otra opción. No te encierres en un ático.",
    en: "If water enters and you could not leave, go to the highest floor. Go onto the roof only if there is no other option. Do not shut yourself in an attic.",
  }),
  consejoGlobal("inundacion", {
    amenaza: "INUNDACION",
    fase: "durante",
    slug: "no-tocar-electricidad",
    prioridad: "VIDA",
    orden: 4,
    certeza: "B",
    es: "No toques equipos eléctricos mojados ni nada eléctrico estando en el agua: puede estar electrificada.",
    en: "Do not touch wet electrical equipment or anything electrical while standing in water: it may be electrified.",
  }),
] as const;

export const CONSEJOS_GLOBALES_DESLIZAMIENTO = [
  consejoGlobal("deslizamiento", {
    amenaza: "DESLIZAMIENTO",
    fase: "durante",
    slug: "flujo-rapido-salir-ya",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    corrimientos: true,
    es: "Si el ruido crece, los árboles crujen, las rocas chocan, o el agua pasa de golpe de clara a lodosa: sal ya. No esperes a confirmar.",
    en: "If the noise grows, trees creak, rocks collide, or the water suddenly turns from clear to muddy: leave now. Do not wait to confirm.",
  }),
  consejoGlobal("deslizamiento", {
    amenaza: "DESLIZAMIENTO",
    fase: "durante",
    slug: "salir-del-camino",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    corrimientos: true,
    es: "Sal del camino del deslizamiento, hacia terreno alto y fuera de su trayectoria. No bajes por el valle.",
    en: "Move out of the path of the slide, to high ground and away from its trajectory. Do not go down the valley.",
  }),
  consejoGlobal("deslizamiento", {
    amenaza: "DESLIZAMIENTO",
    fase: "durante",
    slug: "no-cruzar-vias-con-barro",
    prioridad: "VIDA",
    orden: 3,
    certeza: "B",
    corrimientos: true,
    es: "No cruces vías con barro o inundadas, ni puentes si viene un flujo.",
    en: "Do not cross muddy or flooded roads, or bridges if a flow is coming.",
  }),
  consejoGlobal("deslizamiento", {
    amenaza: "DESLIZAMIENTO",
    fase: "durante",
    slug: "hacerse-un-ovillo",
    prioridad: "VIDA",
    orden: 4,
    certeza: "B",
    corrimientos: true,
    es: "Si no puedes escapar y estás dentro, hazte un ovillo y protégete la cabeza.",
    en: "If you cannot escape and you are inside, curl into a ball and protect your head.",
  }),
  consejoGlobal("deslizamiento", {
    amenaza: "DESLIZAMIENTO",
    fase: "despues",
    slug: "alejarse-y-no-entrar-a-rescatar",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    corrimientos: true,
    es: "Aléjate: pueden venir más deslizamientos. Si hay alguien atrapado, no entres a la zona: indica la ubicación a los rescatistas.",
    en: "Move away: more slides may follow. If someone is trapped, do not enter the area: tell rescuers where they are.",
  }),
] as const;

export const CONSEJOS_GLOBALES_INCENDIO = [
  consejoGlobal("incendio", {
    amenaza: "INCENDIO",
    fase: "durante",
    slug: "evacuar-ya",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "Si la autoridad ordena evacuar o ves el fuego acercarse, sal ya. El fuego puede ir más rápido que el aviso.",
    en: "If authorities order an evacuation or you see the fire approaching, leave now. Fire can move faster than a warning.",
  }),
  consejoGlobal("incendio", {
    amenaza: "INCENDIO",
    fase: "durante",
    slug: "salir-temprano-con-ninos-y-animales",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "Sal temprano con niños, personas mayores y animales. Deja el vehículo apuntando hacia la salida.",
    en: "Leave early with children, older people and animals. Park your vehicle facing the way out.",
  }),
] as const;

/** Tsunami y volcán: amenazas futuras (M3a). Ver `registro-borrador.ts`. */
export const CONSEJOS_GLOBALES_TSUNAMI = [
  consejoGlobal("tsunami", {
    amenaza: "TSUNAMI",
    fase: "durante",
    slug: "rios-y-esteros",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "El tsunami entra por los ríos y esteros, y puede llegar muchos kilómetros adentro. Aléjate también de las desembocaduras.",
    en: "A tsunami travels up rivers and estuaries, and can reach many kilometers inland. Stay away from river mouths too.",
  }),
  consejoGlobal("tsunami", {
    amenaza: "TSUNAMI",
    fase: "durante",
    slug: "no-es-una-sola-ola",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "No es una sola ola. No regreses tras la primera: espera el aviso oficial de fin.",
    en: "It is not a single wave. Do not go back after the first one: wait for the official all-clear.",
  }),
] as const;

export const CONSEJOS_GLOBALES_VOLCAN = [
  consejoGlobal("volcan", {
    amenaza: "ERUPCION_VOLCANICA",
    fase: "durante",
    slug: "evacuar-temprano",
    prioridad: "VIDA",
    orden: 1,
    certeza: "B",
    es: "Evacúa temprano y obedece las órdenes, aunque el entorno parezca seguro.",
    en: "Evacuate early and follow orders, even if your surroundings look safe.",
  }),
  consejoGlobal("volcan", {
    amenaza: "ERUPCION_VOLCANICA",
    fase: "durante",
    slug: "lejos-de-rios-por-los-lahares",
    prioridad: "VIDA",
    orden: 2,
    certeza: "B",
    es: "Aléjate de los ríos que nacen del volcán. Un lahar, flujo de lodo, no se cruza ni se esquiva: avisa a otros.",
    en: "Stay away from rivers that start at the volcano. A lahar, a mudflow, cannot be crossed or dodged: warn others.",
  }),
  consejoGlobal("volcan", {
    amenaza: "ERUPCION_VOLCANICA",
    fase: "durante",
    slug: "ceniza-quedarse-adentro",
    prioridad: "VIDA",
    orden: 3,
    certeza: "B",
    es: "Con ceniza, quédate adentro: cierra puertas y ventanas y apaga los ventiladores. Si sales, usa mascarilla de alta filtración o un paño húmedo, gafas y manga larga.",
    en: "In ashfall, stay indoors: close doors and windows and turn off fans. If you go out, wear a high-filtration mask or a damp cloth, goggles and long sleeves.",
  }),
] as const;
