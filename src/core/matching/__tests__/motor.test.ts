import { describe, it, expect } from "vitest";
import { crearMotorMatching } from "../motor";
import type { ItemAbierto, CapacidadAyuda } from "../contract";

const ahora = new Date("2026-09-03T12:00:00Z");
const motor = crearMotorMatching(() => ahora);

const item = (over: Partial<ItemAbierto>): ItemAbierto => ({
  itemId: "i1",
  categoria: "AGUA_POTABLE",
  codMpio: "66001",
  prioridad: 300,
  prioridadNivel: "MEDIO",
  lastVerifiedAt: null,
  ...over,
});

const cap = (over: Partial<CapacidadAyuda>): CapacidadAyuda => ({
  organizacionId: "o1",
  usuarioId: null,
  categorias: ["AGUA_POTABLE"],
  zonaCodMpio: ["66001"],
  ...over,
});

describe("motorMatching — sugerencias", () => {
  it("no sugiere si la categoría no coincide", () => {
    const r = motor.sugerir([item({})], [cap({ categorias: ["MEDICO"] })]);
    expect(r).toHaveLength(0);
  });

  it("no sugiere si la zona no está cubierta", () => {
    const r = motor.sugerir([item({})], [cap({ zonaCodMpio: ["05001"] })]);
    expect(r).toHaveLength(0);
  });

  it("cobertura amplia (sin zona) sí sugiere, pero con menor peso que la zona exacta", () => {
    const exacta = motor.sugerir([item({})], [cap({ zonaCodMpio: ["66001"] })])[0];
    const amplia = motor.sugerir([item({})], [cap({ zonaCodMpio: [] })])[0];
    expect(amplia).toBeTruthy();
    expect(exacta.score).toBeGreaterThan(amplia.score);
  });

  it("una necesidad CRÍTICA puntúa más alto que una MEDIA", () => {
    const critico = motor.sugerir([item({ prioridadNivel: "CRITICO" })], [cap({})])[0];
    const medio = motor.sugerir([item({ prioridadNivel: "MEDIO" })], [cap({})])[0];
    expect(critico.score).toBeGreaterThan(medio.score);
  });

  it("la frescura reciente suma sobre una verificación vieja", () => {
    const reciente = motor.sugerir([item({ lastVerifiedAt: ahora })], [cap({})])[0];
    const vieja = motor.sugerir(
      [item({ lastVerifiedAt: new Date(ahora.getTime() - 100 * 3_600_000) })],
      [cap({})],
    )[0];
    expect(reciente.score).toBeGreaterThan(vieja.score);
  });

  it("ordena por score descendente", () => {
    const r = motor.sugerir(
      [item({ itemId: "a", prioridadNivel: "MEDIO" }), item({ itemId: "b", prioridadNivel: "CRITICO" })],
      [cap({})],
    );
    expect(r[0].itemId).toBe("b");
  });
});
