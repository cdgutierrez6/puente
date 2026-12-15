import { describe, expect, it } from "vitest";
import { ORIGEN_TILES } from "@/lib/csp";
import { motivoPlantillaInvalida, origenDeTiles, resolverTiles } from "../tiles";

const porDefecto = { plantilla: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", atribucion: "© OpenStreetMap" };
const resolver = (url: string | undefined, atribucion?: string) => resolverTiles({ url, atribucion, porDefecto });

describe("resolverTiles", () => {
  it("sin variable usa el proveedor por defecto sin advertir", () => {
    expect(resolver(undefined)).toEqual({ ...porDefecto, usoPorDefecto: true });
    expect(resolver("   ")).toEqual({ ...porDefecto, usoPorDefecto: true });
  });

  it("acepta un proveedor https válido y usa su atribución", () => {
    const r = resolver(" https://tiles.ejemplo.co/{z}/{x}/{y}.png ", "© Ejemplo");
    expect(r).toEqual({ plantilla: "https://tiles.ejemplo.co/{z}/{x}/{y}.png", atribucion: "© Ejemplo", usoPorDefecto: false });
  });

  it("no hereda la atribución de OSM para otro proveedor", () => {
    expect(resolver("https://tiles.ejemplo.co/{z}/{x}/{y}.png").atribucion).not.toContain("OpenStreetMap");
  });

  it.each([
    ["http://tiles.ejemplo.co/{z}/{x}/{y}.png", "https"],
    ["https://tiles.ejemplo.co/{z}/{x}.png", "{y}"],
    ["no es url {z}{x}{y}", "URL"],
    ["javascript:alert({z}{x}{y})", "https"],
  ])("cae al por defecto y explica por qué con %s", (url, pista) => {
    const r = resolver(url);
    expect(r.usoPorDefecto).toBe(true);
    expect(r.plantilla).toBe(porDefecto.plantilla);
    expect(r.advertencia).toContain(pista);
  });
});

describe("motivoPlantillaInvalida / origenDeTiles", () => {
  it("devuelve null para una plantilla válida", () => {
    expect(motivoPlantillaInvalida(porDefecto.plantilla)).toBeNull();
  });
  it("extrae el origen que debe autorizar la CSP", () => {
    expect(origenDeTiles("https://a.tiles.ejemplo.co:8443/{z}/{x}/{y}.png")).toBe("https://a.tiles.ejemplo.co:8443");
  });
  it("el proveedor por defecto coincide con el origen que autoriza la CSP", () => {
    expect(origenDeTiles(porDefecto.plantilla)).toBe(ORIGEN_TILES);
  });
});
