import { describe, it, expect } from "vitest";
import { agregarConRollup, type ConteoUnidad } from "../rollup";
import { UMBRAL_K_ANONIMATO } from "../../zones/contract";

const c = (ruta: string, total: number, criticos = 0, desactualizados = 0): ConteoUnidad => ({ ruta, total, criticos, desactualizados });

describe("agregarConRollup (K-anonimato con roll-up al padre)", () => {
  it("usa K=5 por defecto: la misma fuente que el mapa", () => {
    expect(UMBRAL_K_ANONIMATO).toBe(5);
    expect(agregarConRollup([c("CO/05/05001", 5)]).celdas).toHaveLength(1);
    expect(agregarConRollup([c("CO/05/05001", 4)]).celdas).toHaveLength(0);
  });

  it("una unidad con exactamente K se publica sola", () => {
    const r = agregarConRollup([c("CO/05/05001", 5, 2, 1)]);
    expect(r.celdas).toEqual([{ ruta: "CO/05/05001", total: 5, criticos: 2, desactualizados: 1, incluyeHijosAbsorbidos: false }]);
    expect(r.casosSuprimidos).toBe(0);
  });

  it("dos hermanas con < K suman en el padre, que se publica si llega a K", () => {
    const r = agregarConRollup([c("CO/05/05001", 3, 1), c("CO/05/05002", 2, 1)]);
    expect(r.celdas).toEqual([{ ruta: "CO/05", total: 5, criticos: 2, desactualizados: 0, incluyeHijosAbsorbidos: true }]);
  });

  it("sube varios niveles hasta alcanzar K", () => {
    const r = agregarConRollup([c("CO/05/05001", 2), c("CO/66/66001", 3)]);
    expect(r.celdas.map((x) => [x.ruta, x.total])).toEqual([["CO", 5]]);
  });

  it("las celdas son una PARTICIÓN: el padre NO incluye al hijo ya publicado (evita restar y desanonimizar)", () => {
    const r = agregarConRollup([c("CO/05/05001", 9), c("CO/05/05002", 2), c("CO/05/05003", 3)]);
    // 05001 se publica sola; 05002+05003 suman 5 y forman el "resto" de CO/05 (sin los 9).
    expect(r.celdas.map((x) => [x.ruta, x.total, x.incluyeHijosAbsorbidos])).toEqual([
      ["CO/05", 5, true],
      ["CO/05/05001", 9, false],
    ]);
  });

  it("lo que ni el país alcanza se suprime y solo se informa como número", () => {
    const r = agregarConRollup([c("CO/05/05001", 2), c("CO/66/66001", 1)]);
    expect(r.celdas).toEqual([]);
    expect(r.casosSuprimidos).toBe(3);
  });

  it("ignora unidades sin casos y no muta la entrada", () => {
    const entrada = [c("CO/05/05001", 0), c("CO/05/05002", 6)];
    const copia = JSON.stringify(entrada);
    expect(agregarConRollup(entrada).celdas.map((x) => x.ruta)).toEqual(["CO/05/05002"]);
    expect(JSON.stringify(entrada)).toBe(copia);
  });

  it("rechaza un K inválido", () => {
    expect(() => agregarConRollup([], 0)).toThrow();
    expect(() => agregarConRollup([], 2.5)).toThrow();
  });

  it("propiedad: toda celda publicada tiene ≥ K y no se pierde ni duplica ningún caso", () => {
    // Generador determinista (LCG) para que un fallo sea reproducible.
    let semilla = 12345;
    const azar = (n: number) => ((semilla = (semilla * 1103515245 + 12345) & 0x7fffffff) % n);
    for (let ronda = 0; ronda < 200; ronda++) {
      const conteos: ConteoUnidad[] = [];
      for (let d = 0; d < 4; d++)
        for (let m = 0; m < 5; m++) conteos.push(c(`CO/0${d}/0${d}00${m}`, azar(8), 0, 0));
      const k = 1 + azar(8);
      const r = agregarConRollup(conteos, k);
      const entrada = conteos.reduce((s, x) => s + x.total, 0);
      const publicado = r.celdas.reduce((s, x) => s + x.total, 0);
      expect(r.celdas.every((x) => x.total >= k)).toBe(true);
      expect(publicado + r.casosSuprimidos).toBe(entrada);
      expect(new Set(r.celdas.map((x) => x.ruta)).size).toBe(r.celdas.length);
    }
  });
});
