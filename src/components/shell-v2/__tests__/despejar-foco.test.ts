import { describe, expect, it } from "vitest";
import { desplazamientoParaDespejar } from "../despejar-foco";

describe("desplazamientoParaDespejar", () => {
  it("no mueve la página si el control ya está por encima de la barra", () => {
    expect(desplazamientoParaDespejar({ top: 100, bottom: 144 }, 80, 787)).toBe(0);
  });
  it("sube lo que asoma por debajo, con un poco de aire", () => {
    expect(desplazamientoParaDespejar({ top: 649, bottom: 795 }, 80, 787)).toBe(16);
  });
  it("no esconde el inicio de un control más alto que el hueco", () => {
    expect(desplazamientoParaDespejar({ top: 90, bottom: 900 }, 80, 500)).toBe(10);
    expect(desplazamientoParaDespejar({ top: 40, bottom: 900 }, 80, 500)).toBe(0);
  });
});
