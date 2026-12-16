/**
 * Consejos para quien está CERCA de una persona atrapada (fase "ayudar-a-atrapado", modo B). T10.9; 09 §8.2.
 *
 * TODOS son `borrador`: ninguno se renderiza hasta que lo firmen personas (no hay excepción
 * provisional para este modo: la tarjeta mínima de D-13-3 es solo de la persona atrapada).
 * Es el modo más riesgoso (09 §0 #5): quien ayuda es quien puede morir o provocar un segundo
 * derrumbe. Por eso la primera idea es "no intentes sacarla" y no hay ningún "cómo remover".
 *
 * Prohibido aquí, y probado: instrucciones de extracción, símbolos INSARAG ("V", "L-", "D-"),
 * torniquete, cifras de tiempo. Las fuentes viven en `atrapado.ts` (una sola lista).
 */
import type { Consejo, FuenteRef } from "../../tipos";
import { definirConsejo } from "./atrapado";

const FASE = "ayudar-a-atrapado" as const;
const UNGRD = (fragmento: string): FuenteRef => ({ fuenteId: "F-UNGRD-01", fragmento });

export const CONSEJOS_AYUDAR_A_ATRAPADO: readonly Consejo[] = [
  definirConsejo({
    id: "sismo.ayudar.primero-tu-seguridad",
    fase: FASE,
    orden: 1,
    pais: "global",
    texto: "Primero, tu seguridad. Si hay olor a gas, cables caídos, agua subiendo o la estructura se mueve, aléjate.",
    textoCorto: "Primero tu seguridad: si hay gas, cables caídos o estructura que se mueve, aléjate.",
    fuentes: [
      { fuenteId: "F-CDC-01", fragmento: "Gas, cables y estructuras (09 §8.2 C-B0)" },
      { fuenteId: "F-READY-SISMO", fragmento: "No entrar a edificios dañados" },
    ],
  }),
  definirConsejo({
    id: "sismo.ayudar.no-sacarla",
    fase: FASE,
    orden: 2,
    texto: "No intentes sacar a la persona de los escombros: puedes ponerte en peligro tú y a ella.",
    textoCorto: "No intentes sacarla de los escombros: es peligroso para los dos.",
    certeza: "A",
    fuentes: [UNGRD("Pág. 41: no intentes sacar a otras personas de los escombros (09 §4 #1)")],
  }),
  definirConsejo({
    id: "sismo.ayudar.avisar",
    fase: FASE,
    orden: 3,
    texto: "Avisa de inmediato al {NUMERO_EMERGENCIA} o a Bomberos. Da la dirección y lo que veas.",
    textoCorto: "Avisa ya al {NUMERO_EMERGENCIA} o a Bomberos; da la dirección.",
    certeza: "A",
    fuentes: [UNGRD("Pág. 41: reportar a los organismos de respuesta (09 §4 #2)")],
  }),
  definirConsejo({
    id: "sismo.ayudar.esperar-y-guiar",
    fase: FASE,
    orden: 4,
    pais: "global",
    texto: "Espera en la calle y guía al personal hasta el sitio.",
    textoCorto: "Espera en la calle y guía al personal hasta el sitio.",
    fuentes: [{ fuenteId: "F-IFRC-02", fragmento: "Dirigir a los rescatistas (09 §4 #3); capítulo de deslizamientos, aplicado por analogía" }],
  }),
  definirConsejo({
    id: "sismo.ayudar.no-entrar",
    fase: FASE,
    orden: 5,
    pais: "global",
    texto: "No entres a edificios dañados.",
    fuentes: [
      { fuenteId: "F-READY-SISMO", fragmento: "Después de un sismo (09 §4 #4)" },
      { fuenteId: "F-CDC-01" },
    ],
  }),
  definirConsejo({
    id: "sismo.ayudar.silencio-y-escuchar",
    fase: FASE,
    orden: 6,
    texto: "Pide silencio a quienes estén cerca. Escucha si la persona golpea o habla.",
    nota: "PROPUESTA derivada de 09 F12 y F2 (C-B4). Sin fuente directa para el momento ANTES de que lleguen los equipos.",
  }),
  definirConsejo({
    id: "sismo.ayudar.hablarle-bajito",
    fase: FASE,
    orden: 7,
    texto: "Si responde, háblale bajito y dile que ya estás avisando.",
    nota:
      "PROPUESTA (09 C-B5). Conflicto C7: 'habla con la persona' (informacion.ts) vs. silencio en la zona de rescate. Solo vale hasta que lleguen los equipos; cuando lleguen manda `sismo.ayudar.cuando-lleguen`.",
  }),
  definirConsejo({
    id: "sismo.ayudar.presion-herida",
    fase: FASE,
    orden: 8,
    texto: "Si sangra, presiona la herida con tela.",
    fuentes: [UNGRD("Presión directa (09 §4 #6, punto 3)")],
  }),
  definirConsejo({
    id: "sismo.ayudar.no-moverla",
    fase: FASE,
    orden: 9,
    bloqueos: ["MEDICO"],
    texto: "No la muevas, salvo que haya un peligro inmediato: fuego, gas o derrumbe.",
    nota: "BLOQUEADO-MED (09 C-B7, M2). La excepción 'salvo peligro inmediato' no está en la fuente (IFRC 2020 limita el movimiento con sospecha de lesión espinal).",
  }),
  definirConsejo({
    id: "sismo.ayudar.comida-y-bebida",
    fase: FASE,
    orden: 10,
    bloqueos: ["MEDICO"],
    texto: "Antes de darle comida o bebida, pregunta a los rescatistas o al {NUMERO_EMERGENCIA}.",
    nota: "BLOQUEADO-MED (09 C-B8, C3, M3). No hay regla ciudadana: ni 'dale agua' ni 'no le des nada'.",
  }),
  definirConsejo({
    id: "sismo.ayudar.peso-encima",
    fase: FASE,
    orden: 11,
    bloqueos: ["MEDICO"],
    texto: "Si tiene algo pesado encima o lleva mucho tiempo atrapada, díselo a los rescatistas apenas lleguen.",
    nota: "BLOQUEADO-MED (09 C-B9, C5, M4). Solo INFORMAR a los equipos; nunca instruir a liberar la compresión (síndrome de aplastamiento).",
  }),
  definirConsejo({
    id: "sismo.ayudar.senal-visible",
    fase: FASE,
    orden: 12,
    texto: "Deja una tela o cinta visible en la calle para guiar al personal.",
    nota: "PROPUESTA (09 C-B10). Sin símbolos de los equipos de rescate: un civil que pinta una marca puede confundirlos (09 R-14).",
  }),
  definirConsejo({
    id: "sismo.ayudar.aviso-gas",
    fase: FASE,
    orden: 13,
    pais: "global",
    texto: "Si hueles gas, no uses llamas ni interruptores. Llama desde lejos del olor.",
    fuentes: [
      { fuenteId: "F-CDC-01", fragmento: "Gas y chispas (09 §4 #11)" },
      { fuenteId: "F-IFRC-01", fragmento: "Peligro de fuga de gas (cap. 13)" },
    ],
    nota: "CONFLICTO C1 (09, juez 14 a.3): texto más conservador. Requiere experto USAR/Bomberos (09 P3); el tipo `Bloqueo` aún no tiene 'EXPERTO_USAR', por eso va como borrador.",
  }),
  definirConsejo({
    id: "sismo.ayudar.cuando-lleguen",
    fase: FASE,
    orden: 14,
    texto: "Cuando lleguen los equipos, quédate fuera de la zona, haz silencio y sigue sus indicaciones.",
    certeza: "A",
    nota: "Fuente: llamado de la Alcaldía de Cali con USAR COL y Bomberos (09 F12, cali.gov.co), fuera de la lista blanca; falta decidir si se añade el dominio.",
  }),
];
