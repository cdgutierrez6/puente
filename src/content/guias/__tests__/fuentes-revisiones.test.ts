import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { estaEnListaBlanca, hostEnDominios, hostHttps, problemasDeFuente, urlsParaVerificar } from "../fuentes";
import { etiquetaDeRevision, firmasVigentes, hashDelTexto, inglesFirmado, sha256Hex } from "../revisiones";
import { aConsejo, aFuente, firmar, ROLES_BASE } from "./fixtures";

describe("lista blanca de fuentes (09 §11.3)", () => {
  it.each([
    "https://portal.gestiondelriesgo.gov.co/x",
    "https://www.sgc.gov.co/",
    "https://www.ready.gov/earthquakes",
    "https://www.ifrc.org/x",
    "https://www.who.int/x",
  ])("acepta %s", (u) => expect(estaEnListaBlanca(u)).toBe(true));

  it.each([
    "http://www.ready.gov/x",
    "https://evilready.gov/x",
    "https://ready.gov.evil.com/x",
    "https://user:pass@www.ready.gov/x",
    "https://ejemplo.com",
    "no es una url",
  ])("rechaza %s", (u) => expect(estaEnListaBlanca(u)).toBe(false));

  it("hostEnDominios exige dominio exacto o subdominio real", () => {
    expect(hostEnDominios("ready.gov", ["ready.gov"])).toBe(true);
    expect(hostEnDominios("a.ready.gov", ["ready.gov"])).toBe(true);
    expect(hostEnDominios("xready.gov", ["ready.gov"])).toBe(false);
    expect(hostHttps("ftp://ready.gov")).toBeNull();
  });

  it("problemasDeFuente exige fechaConsulta AAAA-MM-DD", () => {
    expect(problemasDeFuente(aFuente())).toEqual([]);
    expect(problemasDeFuente(aFuente({ fechaConsulta: "ayer" })).length).toBe(1);
  });

  it("urlsParaVerificar devuelve URLs únicas y ordenadas", () => {
    const f = [aFuente({ id: "a", url: "https://www.ready.gov/b" }), aFuente({ id: "b", url: "https://www.ready.gov/a" }), aFuente({ id: "c", url: "https://www.ready.gov/a" })];
    expect(urlsParaVerificar(f)).toEqual(["https://www.ready.gov/a", "https://www.ready.gov/b"]);
  });
});

describe("sha256Hex puro", () => {
  it.each(["", "abc", "ñandú — 你好", "a".repeat(55), "a".repeat(56), "a".repeat(64), "a".repeat(1000)])(
    "coincide con node:crypto (%#)",
    (s) => expect(sha256Hex(s)).toBe(createHash("sha256").update(s, "utf8").digest("hex")),
  );

  it("el hash cambia si el texto pasa de es a en", () => {
    expect(hashDelTexto({ es: "a", en: "b" })).not.toBe(hashDelTexto({ es: "ab" }));
    expect(hashDelTexto({ es: "a" }, { es: "b" })).not.toBe(hashDelTexto({ es: "a" }));
  });
});

describe("firmasVigentes", () => {
  it("firmado con contenido + idioma-es distintos", () => {
    const c = aConsejo();
    const r = firmasVigentes(c, firmar(c, ROLES_BASE));
    expect(r.firmado).toBe(true);
    if (r.firmado) expect(etiquetaDeRevision(r.firmas)).toContain("Organización de prueba");
  });

  it("la firma de otro consejo no cuenta", () => {
    const c = aConsejo();
    const otra = firmar(aConsejo({ id: "sismo.durante.otro" }), ROLES_BASE);
    expect(firmasVigentes(c, otra).firmado).toBe(false);
  });

  it("inglés: solo se firma con idioma-en vigente, y el texto en inglés debe existir", () => {
    const c = aConsejo({ texto: { es: "Hola.", en: "Hello." } });
    expect(inglesFirmado(c, firmar(c, ROLES_BASE))).toBe(false);
    expect(inglesFirmado(c, firmar(c, ["idioma-en"]))).toBe(true);
    const solo = aConsejo();
    expect(inglesFirmado(solo, firmar(solo, ["idioma-en"]))).toBe(false);
  });
});
