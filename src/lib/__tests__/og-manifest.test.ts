import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { alt, contentType, size } from "@/app/opengraph-image";

const publico = (ruta: string) => join(process.cwd(), "public", ruta);
const VARIANTES_OG = ["apoyar", "para-empresas", "demo"] as const;
const MAX_BYTES = 300 * 1024; // WhatsApp/LinkedIn descartan o recortan imágenes pesadas

describe("Open Graph", () => {
  it("la imagen base es 1200x630 PNG con alt en español", () => {
    expect(size).toEqual({ width: 1200, height: 630 });
    expect(contentType).toBe("image/png");
    expect(alt).toMatch(/Puente/);
  });

  it.each(VARIANTES_OG)("variante %s: PNG 1200x630 y <= 300 KB", (nombre) => {
    const ruta = publico(`og/${nombre}.png`);
    expect(statSync(ruta).size).toBeLessThanOrEqual(MAX_BYTES);
    const cabecera = readFileSync(ruta).subarray(0, 24);
    expect(cabecera.subarray(1, 4).toString("ascii")).toBe("PNG");
    expect(cabecera.readUInt32BE(16)).toBe(1200);
    expect(cabecera.readUInt32BE(20)).toBe(630);
  });
});

describe("manifest enriquecido", () => {
  it("los atajos apuntan a rutas reales y nunca a /sos", () => {
    const atajos = manifest().shortcuts ?? [];
    expect(atajos.map((a) => a.url)).toEqual(["/sos/atrapado?origen=app", "/solicitar", "/mapa"]);
    for (const a of atajos) {
      for (const icono of a.icons ?? []) expect(() => statSync(publico(icono.src))).not.toThrow();
    }
  });

  it("no promete uso sin conexión, y /sw.js no es un archivo estático (lo genera una ruta)", () => {
    expect(() => statSync(publico("sw.js"))).toThrow();
    expect(JSON.stringify(manifest())).not.toMatch(/service.?worker|offline|sin conexi/i);
  });
});
