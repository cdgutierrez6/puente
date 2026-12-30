import { describe, expect, it } from "vitest";
import { esCasoDeVisitante } from "../caso-visitante";
import { ID_INCIDENTE_DEMO, idDemo } from "../constantes";
import { construirDatosDemo } from "../datos";

describe("esCasoDeVisitante", () => {
  it("ningún caso del seed cuenta como de visitante (la lista de ids no se desincroniza)", () => {
    for (const { id } of construirDatosDemo(new Date("2026-01-10T00:00:00Z")).casos) {
      expect(esCasoDeVisitante({ id, incidenteId: ID_INCIDENTE_DEMO }), id).toBe(false);
    }
  });

  it("cualquier otro caso del simulacro sí, y fuera del simulacro no", () => {
    expect(esCasoDeVisitante({ id: idDemo("otro"), incidenteId: ID_INCIDENTE_DEMO })).toBe(true);
    expect(esCasoDeVisitante({ id: idDemo("otro"), incidenteId: "incidente-real" })).toBe(false);
  });
});
