import { describe, expect, it } from "vitest";
import { codificarHastaQueQuepa, excedePeso, presupuestoBitrate } from "../lib/bitrate.mjs";
import { LIMITE_SEGUNDOS, PESO } from "../lib/config.mjs";

describe("presupuestoBitrate", () => {
  it("a la duración máxima, audio + video no superan el peso máximo", () => {
    const { maxrateKbps } = presupuestoBitrate(LIMITE_SEGUNDOS);
    const bytes = ((maxrateKbps + PESO.audioKbps) * 1000 * LIMITE_SEGUNDOS) / 8;
    expect(excedePeso(bytes)).toBe(false);
  });

  it("los videos cortos no pasan del techo (no se malgasta peso)", () => {
    expect(presupuestoBitrate(30).maxrateKbps).toBe(PESO.techoVideoKbps);
  });

  it("más largo = menos tasa, y el buffer es el doble", () => {
    const a = presupuestoBitrate(120);
    const b = presupuestoBitrate(180);
    expect(b.maxrateKbps).toBeLessThan(a.maxrateKbps);
    expect(b.bufsizeKbps).toBe(b.maxrateKbps * 2);
  });

  it("falla si no puede mantener el texto legible", () => {
    expect(() => presupuestoBitrate(1200)).toThrow(/no cabe/);
    expect(() => presupuestoBitrate(0)).toThrow();
  });

  it("excedePeso respeta el umbral exacto", () => {
    expect(excedePeso(PESO.maxMiB * 1048576)).toBe(false);
    expect(excedePeso(PESO.maxMiB * 1048576 + 1)).toBe(true);
  });
});

describe("codificarHastaQueQuepa (política de reintento)", () => {
  const MIB = 1024 * 1024;
  it("si cabe a la primera, no reintenta", async () => {
    const llamadas = [];
    const r = await codificarHastaQueQuepa(5000, async (m) => (llamadas.push(m), 10 * MIB));
    expect(llamadas).toEqual([5000]);
    expect(r.intentos).toBe(1);
  });

  it("si se pasa, baja la tasa por el factor configurado y reintenta hasta que cabe", async () => {
    const llamadas = [];
    const pesos = [30 * MIB, 29 * MIB, 20 * MIB];
    const avisos = [];
    const r = await codificarHastaQueQuepa(4000, async (m) => (llamadas.push(m), pesos[llamadas.length - 1]), { aviso: (b, m) => avisos.push(m) });
    expect(llamadas).toEqual([4000, Math.floor(4000 * 0.85), Math.floor(Math.floor(4000 * 0.85) * 0.85)]);
    expect(r.intentos).toBe(3);
    expect(avisos).toHaveLength(2);
  });

  it("al agotar los intentos FALLA (no entrega un MP4 pesado)", async () => {
    let n = 0;
    await expect(codificarHastaQueQuepa(4000, async () => (n++, 40 * MIB))).rejects.toThrow(/28 MiB.*3 intentos/);
    expect(n).toBe(3);
  });

  it("justo en el tope no cuenta como pasarse", async () => {
    const r = await codificarHastaQueQuepa(4000, async () => 28 * MIB);
    expect(r.intentos).toBe(1);
  });
});
