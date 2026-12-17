import { describe, expect, it } from "vitest";
import { problemasDeTexto } from "../resolver";
import { aConsejo } from "./fixtures";

const problemas = (es: string, over = {}) => problemasDeTexto(aConsejo({ texto: { es }, ...over }));

describe("lista negra de frases (09 §8.3 + 10b §6.4 #6 + juez 14)", () => {
  it.each([
    "Hay ayuda en camino.",
    "Ya vienen por ti.",
    "Te van a rescatar pronto.",
    "Los equipos llegarán enseguida.",
    "Está garantizado.",
    "Estás a salvo aquí.",
    "Aguanta un poco más.",
    "Estarás bien.",
    "No te muevas.",
    "Moverte puede derrumbar más.",
    "Bebe agua.",
    "Toma agua poco a poco.",
    "Usa un torniquete.",
    "Activa el modo avión.",
    "Pinta una V en la pared.",
    "Marca L-1 en la entrada.",
    "Marca D-2.",
    "Llegan en 20 minutos.",
    "Tienes tres horas.",
    "Help is on the way.",
  ])("bloquea: %s", (frase) => {
    expect(problemas(frase).length, frase).toBeGreaterThan(0);
  });

  it.each([
    "Cúbrete la boca y la nariz con la ropa.",
    "Golpea tres veces cada pocos minutos.",
    "Cuida al bebé que está contigo.",
    "No enciendas fuego ni interruptores.",
    "Si sangras, presiona la herida con fuerza.",
    "Llama al {NUMERO_EMERGENCIA} si hay riesgo para la vida.",
    "Hierve el agua durante 1 minuto antes de tomarla.",
  ])("deja pasar: %s", (frase) => {
    expect(problemas(frase), frase).toEqual([]);
  });

  it("cifras de tiempo: prohibidas en atrapamiento, permitidas como procedimiento en otras fases", () => {
    expect(problemas("Espera 5 minutos.", { fase: "atrapado" }).length).toBeGreaterThan(0);
    expect(problemas("Hierve el agua 5 minutos.", { fase: "despues" })).toEqual([]);
  });

  it("(d) cero números literales de 2 o más dígitos", () => {
    for (const t of ["Llama al 123.", "Marca 911.", "Aléjate 50 metros.", "Línea 01 8000 123"]) {
      expect(problemas(t).some((m) => m.includes("número literal")), t).toBe(true);
    }
    expect(problemas("Llama al {NUMERO_EMERGENCIA}.")).toEqual([]);
  });

  it("textoCorto: máximo 90 caracteres y mismas reglas", () => {
    expect(problemasDeTexto(aConsejo({ textoCorto: { es: "x".repeat(91) } })).some((m) => m.includes("90"))).toBe(true);
    expect(problemasDeTexto(aConsejo({ textoCorto: { es: "Llama al 123" } })).length).toBeGreaterThan(0);
    expect(problemasDeTexto(aConsejo({ textoCorto: { es: "Cubre tu boca" } }))).toEqual([]);
  });

  it("también se revisa el texto en inglés", () => {
    expect(problemasDeTexto(aConsejo({ texto: { es: "Cúbrete.", en: "You will be fine." } })).length).toBeGreaterThan(0);
  });
});
