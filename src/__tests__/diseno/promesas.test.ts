import { describe, expect, it } from "vitest";
import { PROMESAS_PROHIBIDAS, encontrarJerga } from "@/content/glosario";
import { TODOS_LOS_TEXTOS_SOS } from "@/components/sos/textos";

/**
 * INVARIANTE (juez, Do No Harm): ningún texto promete rescate, respuesta ni tiempos. La lista
 * vive en glosario.ts (una sola fuente); aquí se prueba que atrapa las variantes que un
 * redactor escribiría de buena fe, y que el copy de /sos actual no las contiene.
 * El barrido de todas las pantallas lo hace emojis-y-jerga.test.ts con la misma lista.
 */
describe("promesas prohibidas", () => {
  it.each([
    "Se atenderá lo antes posible.",
    "La ayuda en camino llega pronto",
    "Ya vamos para allá",
    "Llegaremos en un rato",
    "Te rescataremos hoy",
    "Te vamos a rescatar",
    "Un equipo va en camino",
    "Pronto estarás a salvo",
    "Tu solicitud se atendera lo antes posible",
  ])("NEGATIVO: atrapa «%s»", (frase) => {
    expect(encontrarJerga(frase)).not.toEqual([]);
  });

  it.each([
    "Llama primero a la línea de emergencias.",
    "Puente no puede asegurar que alguien te responda.",
    "Nadie ha llegado todavía a revisar tu solicitud.",
  ])("no da falso positivo con «%s»", (frase) => {
    expect(encontrarJerga(frase)).toEqual([]);
  });

  it("la lista no se vació por accidente", () => {
    expect(PROMESAS_PROHIBIDAS.length).toBeGreaterThanOrEqual(15);
  });

  it("ningún texto fijo de /sos contiene una promesa", () => {
    const hallados = TODOS_LOS_TEXTOS_SOS.flatMap((t) => encontrarJerga(t).map((p) => `${p} en «${t.slice(0, 50)}»`));
    expect(hallados).toEqual([]);
  });
});
