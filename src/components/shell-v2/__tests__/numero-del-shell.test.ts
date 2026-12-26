import { describe, expect, it } from "vitest";
import { PAIS_NO_ENCONTRADO_PARAM, numeroPrincipalParaMostrar, paisDeParametro, resolverNumerosEmergencia } from "@/content/emergencia";
import { OPCIONES_PAIS } from "@/components/solicitar-v2/respuestas";
import { RUTAS_CON_SELECTOR_DE_PAIS, hrefConPaisDelShell, numeroDelShellPara, numeroSoloValeEnColombia, numerosDelShellPara, paisEfectivoDelShell, rutaConSelectorDePais } from "../numero-del-shell";

const principal = (c: string) => numeroPrincipalParaMostrar(resolverNumerosEmergencia(c));

describe("numeroDelShellPara: el país de ?pais= manda en todas las rutas", () => {
  it("no convierte una ruta rara en un salto a otro sitio", () => {
    for (const href of ["/..//evil.example", "/.//evil.example", "/%2e%2e//evil.example"]) {
      expect(hrefConPaisDelShell(href, "MX")).toBe(href);
    }
  });
  it("declara /sos y /solicitar", () => {
    expect([...RUTAS_CON_SELECTOR_DE_PAIS]).toEqual(["/sos", "/solicitar"]);
    expect(rutaConSelectorDePais("/solicitar")).toBe(true);
    expect(rutaConSelectorDePais("/sos/cerca")).toBe(true);
    expect(rutaConSelectorDePais("/solicitarx")).toBe(false);
  });
  it("/solicitar con México ofrece el número del registro, nunca el 123", () => {
    expect(numeroDelShellPara("MX")).toBe(principal("MX"));
    expect(numeroDelShellPara("MX")).not.toBe("123");
  });
  it("sin país o con CO sigue en 123", () => {
    expect(numeroDelShellPara(null)).toBe("123");
    expect(numeroDelShellPara("CO")).toBe("123");
  });
  it("código no registrado => 112", () => {
    expect(numeroDelShellPara(PAIS_NO_ENCONTRADO_PARAM)).toBe("112");
  });
  it("/sos y /solicitar dicen lo MISMO ante cualquier ?pais= (antes /sos caía a 123 con uno mal escrito)", () => {
    for (const valor of [null, "", "ZZ", "MEX", "<script>", " MX", "mx", "COL", "CO", "MX"]) {
      expect(numeroDelShellPara(valor), String(valor)).toBe(numeroDelShellPara(valor));
    }
    expect(numeroDelShellPara("ZZ")).toBe("112");
    expect(numeroDelShellPara(" ")).toBe("112");
    expect(numeroDelShellPara("")).toBe("123"); // vacío = ausente: no expresa ninguna intención
  });
  it("con país elegido el shell nunca ofrece el 123 y no lo rotula como de Colombia", () => {
    for (const pais of ["MX", "ES", "EC", "CR", "VE"]) {
      expect(numerosDelShellPara(pais), pais).not.toContain("123");
      expect(numeroSoloValeEnColombia("/mapa", pais), pais).toBe(false);
    }
    expect(numeroSoloValeEnColombia("/mapa", "CO")).toBe(true);
  });
  it("número sin confirmar: el local primero y los de respaldo, sin repetirlo", () => {
    expect(numerosDelShellPara("MX")).toEqual(["911", "112"]);
    expect(numerosDelShellPara("ES")).toEqual(["112", "911"]);
    expect(numerosDelShellPara("CO")).toEqual(["123"]);
  });
  it("hrefConPaisDelShell conserva el país en todo enlace interno, sin tocar los demás", () => {
    expect(hrefConPaisDelShell("/mapa", "MX")).toBe("/mapa?pais=MX");
    expect(hrefConPaisDelShell("/solicitar?modo=escribir#x", "MX")).toBe("/solicitar?modo=escribir&pais=MX#x");
    for (const href of ["#contenido", "tel:123", "https://x.test/", "//x.test", "/api/geo/CO", "/sos?pais=PE"]) {
      expect(hrefConPaisDelShell(href, "MX"), href).toBe(href);
    }
    expect(hrefConPaisDelShell("/mapa", null)).toBe("/mapa");
    expect(hrefConPaisDelShell("/mapa", "CO")).toBe("/mapa");
  });
  it("INVARIANTE shell == asistente: para cada país de la lista distinto de CO", () => {
    for (const o of OPCIONES_PAIS.filter((p) => p.codigo !== "CO")) {
      const n = numeroDelShellPara(o.codigo);
      expect(n, o.codigo).toBe(principal(o.codigo));
      expect(n, o.codigo).not.toBe("123");
    }
  });
});

describe("paisDeParametro / numeroDelShellPara: ?pais= mal formado falla cerrado", () => {
  const MALOS = ["MEX", "México", " MX", "M1", " ", "<script>", "mx ", "1", "ZZ", "XX"];
  it.each(MALOS)("'%s' en /solicitar nunca ofrece el 123", (valor) => {
    expect(numeroDelShellPara(valor)).not.toBe("123");
  });
  it.each(["MEX", "México", " MX", "M1", " ", "<script>"])("'%s' (inválido) se normaliza a XX", (valor) => {
    expect(paisDeParametro(valor)).toBe("XX");
  });
  it("ausente, CO y co siguen siendo Colombia (123)", () => {
    expect(numeroDelShellPara(null)).toBe("123");
    expect(numeroDelShellPara("CO")).toBe("123");
    expect(numeroDelShellPara("co")).toBe("123");
    expect(paisDeParametro(undefined)).toBe("CO");
    // "?pais=" vacío no expresa intención: igual que el asistente (paisInicialDesdeParametro), es Colombia.
    expect(paisDeParametro("")).toBe("CO");
    expect(numeroDelShellPara("")).toBe("123");
  });
  it("varios valores: manda el primero y nunca se cae al 123 si no es CO", () => {
    expect(paisDeParametro(["MX", "CO"])).toBe("MX");
    expect(paisDeParametro([])).toBe("XX");
  });
});

describe("paisEfectivoDelShell: el país que fijó el asistente gana sobre una URL que va por detrás", () => {
  it("/solicitar: undefined => manda la URL (servidor, hidratación, nadie fijó país)", () => {
    expect(paisEfectivoDelShell("/solicitar", null, undefined)).toBeNull();
    expect(paisEfectivoDelShell("/solicitar", "MX", undefined)).toBe("MX");
  });
  it("/solicitar: el store gana aunque la URL siga sin país (el defecto observado: URL atrasada)", () => {
    expect(paisEfectivoDelShell("/solicitar", null, "MX")).toBe("MX");
    expect(paisEfectivoDelShell("/solicitar", null, "XX")).toBe("XX");
  });
  it("/solicitar: null (Colombia fijada) gana sobre un ?pais=MX viejo en la URL", () => {
    expect(paisEfectivoDelShell("/solicitar", "MX", null)).toBeNull();
  });
  it("/sos y /mapa: la URL sigue mandando, el store no se mira", () => {
    for (const ruta of ["/sos", "/mapa"]) {
      expect(paisEfectivoDelShell(ruta, "MX", null), ruta).toBe("MX");
      expect(paisEfectivoDelShell(ruta, null, "MX"), ruta).toBeNull();
    }
  });
  it("de punta a punta con numeroDelShellPara: MX => 112/911 del registro, Colombia => 123, XX => 112", () => {
    const num = (paisUrl: string | null, activo: string | null | undefined) =>
      numeroDelShellPara(paisEfectivoDelShell("/solicitar", paisUrl, activo));
    expect(num(null, "MX")).toBe(principal("MX"));
    expect(num(null, "MX")).not.toBe("123");
    expect(num("MX", null)).toBe("123");
    expect(num(null, "XX")).toBe("112");
  });
});
