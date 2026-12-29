import { describe, it, expect } from "vitest";
import { encontrarJerga, frasesLargas } from "@/content/glosario";
import { DURACION_GUION_S, DURACION_PRIMER_TRAMO_S, GUION_90_SEGUNDOS, RUTA_PANEL_DE_EJEMPLO } from "../guion-90s";

describe("guion de 90 segundos", () => {
  it("los tramos son contiguos, no se solapan y suman exactamente 90 s", () => {
    expect(GUION_90_SEGUNDOS[0].desdeS).toBe(0);
    for (let i = 1; i < GUION_90_SEGUNDOS.length; i++) {
      expect(GUION_90_SEGUNDOS[i].desdeS).toBe(GUION_90_SEGUNDOS[i - 1].hastaS);
    }
    expect(GUION_90_SEGUNDOS.at(-1)!.hastaS).toBe(DURACION_GUION_S);
    expect(DURACION_GUION_S).toBe(90);
  });

  it("los primeros 30 s son un solo tramo de lectura, sin acciones, que dice que no hay datos reales y da el 123", () => {
    const primero = GUION_90_SEGUNDOS[0];
    expect(primero.hastaS).toBe(DURACION_PRIMER_TRAMO_S);
    expect(primero.href).toBeNull();
    expect(primero.texto).toMatch(/sin datos reales/i);
    expect(primero.texto).toContain("123");
  });

  it("el último tramo lleva al panel de ejemplo", () => {
    expect(GUION_90_SEGUNDOS.at(-1)!.href).toBe(RUTA_PANEL_DE_EJEMPLO);
  });

  it("todo enlace trae su etiqueta y viceversa", () => {
    for (const t of GUION_90_SEGUNDOS) expect(Boolean(t.href)).toBe(Boolean(t.etiquetaEnlace));
  });

  it("el texto es de cara al público: sin jerga, sin promesas de rescate y con frases cortas", () => {
    for (const t of GUION_90_SEGUNDOS) {
      const visible = `${t.titulo}. ${t.texto}`;
      expect(encontrarJerga(visible), t.clave).toEqual([]);
      expect(frasesLargas(visible), t.clave).toEqual([]);
    }
  });

  it("nunca pide ni promete datos reales ni patrocinio", () => {
    const todo = GUION_90_SEGUNDOS.map((t) => t.texto).join(" ");
    expect(todo).not.toMatch(/patrocin|donaci|sponsor/i);
  });
});
