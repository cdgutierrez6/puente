import { describe, it, expect } from "vitest";
import type { EstadoItem } from "@prisma/client";
import { decidirAcciones } from "../acciones-item";

describe("decidirAcciones", () => {
  it("sin permiso de operar no se ofrece nada (el servidor lo rechazaría)", () => {
    for (const estado of ["NUEVO", "ASIGNADO", "EN_PROGRESO"] as EstadoItem[]) {
      for (const reclamado of [true, false]) {
        expect(decidirAcciones({ estado, reclamado }, false)).toEqual({ principal: null, secundarias: [] });
      }
    }
  });

  it("necesidad nueva sin reclamo: reclamar es lo principal y descartar queda en el menú", () => {
    expect(decidirAcciones({ estado: "NUEVO", reclamado: false }, true)).toEqual({
      principal: "RECLAMAR",
      secundarias: ["DESCARTAR"],
    });
  });

  it("sin reclamo y fuera de NUEVO no hay acciones", () => {
    expect(decidirAcciones({ estado: "RESUELTO", reclamado: false }, true).principal).toBeNull();
  });

  it("asignada: lo principal es pasar a en progreso", () => {
    const r = decidirAcciones({ estado: "ASIGNADO", reclamado: true }, true);
    expect(r.principal).toBe("EN_PROGRESO");
    expect(r.secundarias).toEqual(["VER_CONTACTO", "COMPLETAR", "LIBERAR"]);
  });

  it("en progreso: lo principal es completar", () => {
    const r = decidirAcciones({ estado: "EN_PROGRESO", reclamado: true }, true);
    expect(r.principal).toBe("COMPLETAR");
    expect(r.secundarias).toEqual(["VER_CONTACTO", "LIBERAR"]);
  });

  it("con reclamo, las acciones que existían (contacto, completar, liberar) siguen disponibles", () => {
    const r = decidirAcciones({ estado: "ASIGNADO", reclamado: true }, true);
    const todas = [r.principal, ...r.secundarias];
    expect(todas).toEqual(expect.arrayContaining(["VER_CONTACTO", "EN_PROGRESO", "COMPLETAR", "LIBERAR"]));
  });

  it("una acción principal nunca se repite en el menú", () => {
    for (const estado of ["NUEVO", "ASIGNADO", "EN_PROGRESO"] as EstadoItem[]) {
      for (const reclamado of [true, false]) {
        const r = decidirAcciones({ estado, reclamado }, true);
        expect(r.secundarias).not.toContain(r.principal);
      }
    }
  });
});
