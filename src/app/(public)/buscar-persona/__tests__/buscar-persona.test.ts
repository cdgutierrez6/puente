import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import BuscarPersonaPage from "../page";
import { BLOQUES_BUSCAR_PERSONA } from "@/content/buscar-persona";
import { AVISO_NUMERO_SIN_CURAR } from "@/content/emergencia";
import { encontrarJerga } from "@/content/glosario";

const renderizar = async (pais?: string) =>
  renderToStaticMarkup(await BuscarPersonaPage({ searchParams: Promise.resolve(pais === undefined ? {} : { pais }) }));
const telefonos = (marcado: string) => [...marcado.matchAll(/href="tel:(\d+)"/g)].map((m) => m[1]);
const html = await renderizar();
const texto = html.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const todosLosEnlaces = BLOQUES_BUSCAR_PERSONA.flatMap((b) => b.enlaces);

describe("/buscar-persona", () => {
  it("lo primero enfocable es la llamada de emergencia", () => {
    const main = html.slice(html.indexOf("<main"));
    expect(main.match(/<(a|button|input|select|textarea)\b[^>]*>/)?.[0]).toContain('href="tel:');
  });

  it.each([undefined, "CO", "co"])("en Colombia (?pais=%s) ofrece el 123 primero, sin 112 ni 911 ni 'no confirmado'", async (pais) => {
    const marcado = await renderizar(pais);
    expect(telefonos(marcado)[0]).toBe("123");
    expect(telefonos(marcado)).not.toContain("112");
    expect(telefonos(marcado)).not.toContain("911");
    expect(marcado).not.toContain("No tenemos confirmado");
  });

  it("en México ofrece primero el 911 del registro, con el mismo aviso y respaldo que /sos", async () => {
    const marcado = await renderizar("MX");
    expect(telefonos(marcado)).toEqual(["911", "112"]);
    expect(marcado).not.toContain("No tenemos confirmado el número de emergencias de este lugar");
    expect(marcado).toContain(AVISO_NUMERO_SIN_CURAR);
  });

  it("un país ilegible no recibe el 123 (falla cerrado)", async () => {
    expect(telefonos(await renderizar("<x>"))).toEqual(["112", "911"]);
  });

  it("los tres bloques salen en orden: oficial, mensaje, herramientas ciudadanas", () => {
    expect(BLOQUES_BUSCAR_PERSONA.map((b) => b.id)).toEqual(["oficial", "mensaje", "ciudadanas"]);
  });

  it("cero formularios, campos, botones de envío ni peticiones", () => {
    expect(html).not.toMatch(/<(form|input|textarea|select|button|img|video|script)\b/);
    const fuente = readFileSync(join(process.cwd(), "src/app/(public)/buscar-persona/page.tsx"), "utf8");
    expect(fuente).not.toMatch(/prisma|fetch\(|"use client"|getUserMedia|face-api/i);
  });

  it("todo enlace externo abre con rel noopener noreferrer", () => {
    const externos = html.match(/<a\b[^>]*href="https?:[^>]*>/g) ?? [];
    expect(externos.length).toBeGreaterThan(0);
    for (const a of externos) expect(a).toContain('rel="noopener noreferrer"');
  });

  it("cada enlace lleva fecha de consulta y lo que falta por comprobar", () => {
    for (const e of todosLosEnlaces) {
      expect(e.consultado).toMatch(/\d{4}/);
      expect(e.porVerificar.length).toBeGreaterThan(0);
      expect(texto).toContain(`Dato consultado en ${e.consultado}`);
    }
  });

  it("las herramientas no oficiales llevan la advertencia y ninguna es oficial", () => {
    expect(texto).toContain("No son oficiales. Piensa qué datos dejas.");
    const ciudadanas = BLOQUES_BUSCAR_PERSONA.find((b) => b.id === "ciudadanas")!;
    expect(ciudadanas.enlaces.every((e) => e.estado === "no-oficial")).toBe(true);
    const oficial = BLOQUES_BUSCAR_PERSONA.find((b) => b.id === "oficial")!;
    expect(oficial.enlaces.every((e) => e.estado === "oficial")).toBe(true);
  });

  it("sin jerga ni promesas de rescate, y sin patrocinio ni donaciones", () => {
    expect(encontrarJerga(texto)).toEqual([]);
    expect(texto).not.toMatch(/patrocin|sponsor|dona(r|ci)/i);
    expect(texto).toContain("no puede asegurar");
  });
});
