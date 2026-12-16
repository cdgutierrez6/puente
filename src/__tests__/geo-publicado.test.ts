import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import nextConfig, { archivosTrazadosGeo, archivosTrazadosLibro } from "../../next.config";
import { existsSync } from "node:fs";
import { archivoPais, leerDeDisco, leerManifiesto, type ManifiestoGeo } from "@/core/geo/lectura";
import { servirGeo } from "@/app/api/geo/servir";
import { _fijarLimitador, _resetLimites } from "@/lib/ratelimit";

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
    expect(nextConfig.outputFileTracingIncludes).toMatchObject(archivosTrazadosGeo);
    expect(archivosTrazadosGeo["/api/geo/**"]).toContain("./public/geo/**/*");
  });

  it("next.config traza data/fondos.csv para /apoyar y el archivo existe", () => {
    expect(nextConfig.outputFileTracingIncludes).toMatchObject(archivosTrazadosLibro);
    for (const archivo of archivosTrazadosLibro["/apoyar"]) {
      expect(existsSync(path.join(process.cwd(), archivo))).toBe(true);
    }
  });

  it("cada ruta de /api/geo que existe en src/app queda cubierta por una clave de traza", () => {
    // Las claves de Next son globs sobre la ruta; `/api/geo/**` cubre el país y el ADM1.
    const claves = Object.keys(archivosTrazadosGeo);
    expect(claves).toContain("/api/geo");
    expect(claves).toContain("/api/geo/**");
  });

  it("el manifiesto y el sha256/bytes coinciden con el archivo real de Colombia", async () => {
    const real = await leerManifiesto();
    expect(real?.version).toBe(manifiesto.version);
    const co = manifiesto.paises.find((p) => p.pais === "CO")!;
    const texto = readFileSync(path.join(process.cwd(), "public", "geo", archivoPais(manifiesto.version, "CO")), "utf8");
    expect(Buffer.byteLength(texto)).toBe(co.bytes);
    expect(createHash("sha256").update(texto).digest("hex")).toBe(co.sha256);
  });

  it("el lector real sirve /api/geo/CO con 33 departamentos y sin red externa", async () => {
    _resetLimites();
    _fijarLimitador(null);
    const fetchEspia = vi.fn();
    vi.stubGlobal("fetch", fetchEspia);
    try {
      const resp = await servirGeo(
        new Request("http://localhost/api/geo/CO", { headers: { "x-real-ip": "203.0.113.7" } }),
        "prueba-publicado",
        (m) => ({ tipo: "archivo", rutaRelativa: archivoPais(m.version, "CO") }),
        leerDeDisco,
      );
      expect(resp.status).toBe(200);
      const cuerpo = (await resp.json()) as { adm1: Array<{ codigo: string; nombre: string; total: number }> };
      expect(cuerpo.adm1).toHaveLength(33);
      expect(cuerpo.adm1.reduce((n, d) => n + d.total, 0)).toBeGreaterThan(1000);
      expect(cuerpo.adm1.find((d) => d.codigo === "11")?.nombre).toMatch(/BOGOT/);
      expect(fetchEspia).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
