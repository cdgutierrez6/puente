import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { servirGeo, servirManifiesto } from "../servir";
import { _resetLimites, _fijarLimitador } from "@/lib/ratelimit";
import { archivoPais, CACHE_CORTO, CACHE_INMUTABLE, type LeerArchivo, type ManifiestoGeo } from "@/core/geo/lectura";

const MANIFIESTO: ManifiestoGeo = {
  formato: 1,
  version: "v1",
  generadoEn: "2026-12-15T00:00:00Z",
  paises: [{ pais: "CO", particionado: false, bytes: 10, sha256: "x", totalAdm1: 1, totalAdm2: 1, fuente: "DANE", licencia: "l", atribucion: "a" }],
};
const ARCHIVOS: Record<string, string> = {
  "manifiesto.json": JSON.stringify(MANIFIESTO),
  [archivoPais("v1", "CO")]: '{"ejemplo":true}',
};
const leer: LeerArchivo = async (r) => ARCHIVOS[r] ?? null;
const req = (qs = "", ip = "203.0.113.9") => new Request(`http://localhost/api/geo/CO${qs}`, { headers: { "x-real-ip": ip } });
const resolver = (m: ManifiestoGeo) => ({ tipo: "archivo" as const, rutaRelativa: archivoPais(m.version, "CO") });

let consola: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  _resetLimites();
  _fijarLimitador(null);
  consola = vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => consola.mockRestore());

describe("servirGeo", () => {
  it("con ?v= vigente: inmutable; sin v: caché corta; JSON con nosniff", async () => {
    const a = await servirGeo(req("?v=v1"), "t", resolver, leer);
    expect(a.status).toBe(200);
    expect(a.headers.get("Cache-Control")).toBe(CACHE_INMUTABLE);
    expect(a.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(await a.json()).toEqual({ ejemplo: true });
    expect((await servirGeo(req(), "t", resolver, leer)).headers.get("Cache-Control")).toBe(CACHE_CORTO);
  });

  it("versión vieja o malformada: 404 sin caché", async () => {
    for (const qs of ["?v=v0", "?v=..%2Fx"]) {
      const r = await servirGeo(req(qs), "t", resolver, leer);
      expect(r.status).toBe(404);
      expect(r.headers.get("Cache-Control")).toBe("no-store");
    }
  });

  it("429 con Retry-After tras 60 peticiones, sin leer disco", async () => {
    for (let i = 0; i < 60; i++) expect((await servirGeo(req(), "t", resolver, leer)).status).toBe(200);
    const spy = vi.fn(leer);
    const r = await servirGeo(req(), "t", resolver, spy);
    expect(r.status).toBe(429);
    expect(Number(r.headers.get("Retry-After"))).toBeGreaterThanOrEqual(1);
    expect(spy).not.toHaveBeenCalled();
  });

  it("sin manifiesto: 404 'aún no publicado'; archivo prometido y ausente: 503 sin caché", async () => {
    expect((await servirGeo(req(), "t", resolver, async () => null)).status).toBe(404);
    const sinCuerpo: LeerArchivo = async (r) => (r === "manifiesto.json" ? ARCHIVOS[r] : null);
    const r = await servirGeo(req(), "t", resolver, sinCuerpo);
    expect(r.status).toBe(503);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
  });

  it("manifiesto corrupto: 503 sin filtrar detalles", async () => {
    const r = await servirGeo(req(), "t", resolver, async () => "{no es json");
    expect(r.status).toBe(503);
    expect(JSON.stringify(await r.json())).not.toMatch(/JSON|position/i);
  });

  it("ausenteEs404: un ADM1 inexistente es 404, no 503", async () => {
    const r = await servirGeo(req(), "t", () => ({ tipo: "archivo", rutaRelativa: "v1/CO/99.json", ausenteEs404: true }), leer);
    expect(r.status).toBe(404);
  });

  it("el manifiesto usa caché corta", async () => {
    const r = await servirManifiesto(req(), leer);
    expect(r.status).toBe(200);
    expect(r.headers.get("Cache-Control")).toBe(CACHE_CORTO);
  });
});
