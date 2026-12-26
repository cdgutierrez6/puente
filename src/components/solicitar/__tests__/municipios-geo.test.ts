import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { municipiosDeGeo } from "../municipios";

/** El formulario escrito v2 ofrece los mismos municipios que el asistente, no solo los de la base. */
describe("municipiosDeGeo", () => {
  // /api/geo/CO sirve este archivo versionado.
  const geo = join(process.cwd(), "public", "geo");
  const version = readdirSync(geo).find((n) => n.startsWith("co-"))!;
  const archivo: unknown = JSON.parse(readFileSync(join(geo, version, "CO.json"), "utf8"));

  it("trae los 1122 municipios de los 33 departamentos, con el código DANE que pide el envío", () => {
    const lista = municipiosDeGeo(archivo);
    expect(lista).toHaveLength(1122);
    expect(new Set(lista.map((m) => m.depto)).size).toBe(33);
    expect(lista.every((m) => /^\d{5}$/.test(m.codDane))).toBe(true);
    expect(lista.find((m) => m.codDane === "05001")?.depto).toMatch(/antioquia/i);
  });

  it("una respuesta con otra forma no rompe la pantalla", () => {
    expect(municipiosDeGeo(null)).toEqual([]);
    expect(municipiosDeGeo({ municipios: [] })).toEqual([]);
  });
});
