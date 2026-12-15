import { describe, it, expect } from "vitest";
import { lineaDeEstado } from "../linea-estado";

const alcanzados = (e: Parameters<typeof lineaDeEstado>[0]) =>
  lineaDeEstado(e).filter((p) => p.alcanzado).map((p) => p.id);

describe("lineaDeEstado", () => {
  it("siempre muestra los cuatro pasos en orden", () => {
    expect(lineaDeEstado({ estadoVerificacion: "NO_VERIFICADO", cantidadHilos: 0 }).map((p) => p.id)).toEqual([
      "RECIBIDO", "REVISADO", "TOMADO", "RESUELTO",
    ]);
  });
  it("caso recién recibido: solo Recibido", () => {
    expect(alcanzados({ estadoVerificacion: "NO_VERIFICADO", cantidadHilos: 0 })).toEqual(["RECIBIDO"]);
  });
  it("verificado: Revisado", () => {
    expect(alcanzados({ estadoVerificacion: "VERIFICADO", cantidadHilos: 0 })).toEqual(["RECIBIDO", "REVISADO"]);
  });
  it("un hilo abierto: Tomado, aunque no esté verificado", () => {
    expect(alcanzados({ estadoVerificacion: "NO_VERIFICADO", cantidadHilos: 1 })).toEqual(["RECIBIDO", "TOMADO"]);
  });
  it("DISPUTADO no cuenta como revisado", () => {
    expect(alcanzados({ estadoVerificacion: "DISPUTADO", cantidadHilos: 0 })).toEqual(["RECIBIDO"]);
  });
  it("Resuelto NUNCA se infiere de hilos cerrados: solo con señal explícita", () => {
    expect(alcanzados({ estadoVerificacion: "VERIFICADO", cantidadHilos: 3 })).not.toContain("RESUELTO");
    expect(alcanzados({ estadoVerificacion: "VERIFICADO", cantidadHilos: 3, resuelto: true })).toContain("RESUELTO");
  });
});
