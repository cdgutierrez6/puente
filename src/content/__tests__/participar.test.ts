import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactoPrivado } from "@/components/ContactoPrivado";
import { ALIARSE, CAPTURAS, CONTACTO_PRIVADO, CONTRIBUIR, CORRELO } from "../participar";

const RAIZ = process.cwd();
const textos = [
  ALIARSE.titulo,
  ALIARSE.introduccion,
  ...ALIARSE.formas,
  ALIARSE.limites,
  CONTRIBUIR.titulo,
  CONTRIBUIR.introduccion,
  CORRELO.introduccion,
  CORRELO.estado,
  ...CAPTURAS.flatMap((c) => [c.alt, c.pie]),
];
const contacto = (canal: typeof CONTACTO_PRIVADO) =>
  renderToStaticMarkup(createElement(ContactoPrivado, { canal, sinCanal: "Sin canal privado", clase: "x" }));

describe("participar: sin promesas ni datos inventados", () => {
  it("sin cifras, facturas, deducciones, beneficios ni la palabra 'socio'", () => {
    for (const t of textos) expect(t).not.toMatch(/\d|\bsocios?\b|deduc|beneficio|recompensa|garantiz/i);
    expect(ALIARSE.limites).toContain("no podemos emitir factura");
  });

  it("cada comando para correrlo existe en CONTRIBUTING.md", () => {
    const guia = readFileSync(join(RAIZ, "CONTRIBUTING.md"), "utf8");
    for (const comando of CORRELO.comandos) expect(guia).toContain(comando);
  });

  it("cada captura existe en public/ (si no, la portada muestra una imagen rota)", () => {
    for (const c of CAPTURAS) expect(existsSync(join(RAIZ, "public", c.archivo)), c.archivo).toBe(true);
  });
});

describe("canal privado de contacto", () => {
  it("vacío mientras la persona a cargo no dé el dato", () => {
    expect(CONTACTO_PRIVADO).toBeNull();
  });

  it("sin canal no pinta ningún enlace; con canal, solo entonces", () => {
    expect(contacto(null)).toContain("Sin canal privado");
    expect(contacto(null)).not.toContain("<a ");
    const conCanal = contacto({ texto: "Canal de ejemplo", url: "https://ejemplo.invalid/contacto" });
    expect(conCanal).toContain('href="https://ejemplo.invalid/contacto"');
    expect(conCanal).not.toContain("Sin canal privado");
  });
});
