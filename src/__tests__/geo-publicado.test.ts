import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import nextConfig, { archivosTrazadosGeo } from "../../next.config";
import type { ManifiestoGeo } from "@/core/geo/lectura";

/**
 * El asistente de solicitud (v2) elige el municipio desde /api/geo/CO. Si el manifiesto vuelve a
 * "sin-publicar" o la función de Vercel no lleva public/geo, la persona no puede avanzar.
 */
describe("geografía publicada", () => {
  const manifiesto = JSON.parse(
    readFileSync(path.join(process.cwd(), "public", "geo", "manifiesto.json"), "utf8"),
  ) as ManifiestoGeo;

  it("el manifiesto publica Colombia con sus municipios", () => {
    expect(manifiesto.version).not.toBe("sin-publicar");
    const co = manifiesto.paises.find((p) => p.pais === "CO");
    expect(co?.totalAdm2).toBeGreaterThan(1000);
    expect(co?.licencia).toBeTruthy();
  });

  it("el archivo que promete el manifiesto existe", () => {
    const texto = readFileSync(path.join(process.cwd(), "public", "geo", manifiesto.version, "CO.json"), "utf8");
    expect(texto.length).toBeGreaterThan(1000);
  });

  it("next.config incluye public/geo en la traza de /api/geo (en Vercel public/ no viaja en la función)", () => {
    expect(nextConfig.outputFileTracingIncludes).toEqual(archivosTrazadosGeo);
    expect(archivosTrazadosGeo["/api/geo/**"]).toContain("./public/geo/**/*");
  });
});
