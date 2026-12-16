import { describe, expect, it } from "vitest";
import { ORIGEN_TILES } from "@/lib/csp";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ATRIBUCION_OSM, motivoPlantillaInvalida, origenDeTiles, resolverTiles } from "../tiles";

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

describe("ATRIBUCION_OSM (licencia ODbL)", () => {
  it("acredita a OpenStreetMap con un enlace real a su página de copyright", () => {
    expect(ATRIBUCION_OSM).toContain('href="https://www.openstreetmap.org/copyright"');
    expect(ATRIBUCION_OSM).toContain(">OpenStreetMap</a>");
    expect(ATRIBUCION_OSM).toContain("©");
  });

  it("el enlace abre fuera y no filtra window.opener", () => {
    expect(ATRIBUCION_OSM).toContain('target="_blank"');
    expect(ATRIBUCION_OSM).toContain('rel="noopener noreferrer"');
  });

  it("la página del mapa usa ESTA atribución para los tiles por defecto (una sola fuente de verdad)", () => {
    const pagina = readFileSync(join(process.cwd(), "src/app/(public)/mapa/page.tsx"), "utf8");
    expect(pagina).toMatch(/atribucion:\s*ATRIBUCION_OSM/);
  });
});
