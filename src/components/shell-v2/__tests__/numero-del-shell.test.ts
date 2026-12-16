import { describe, expect, it } from "vitest";
import { numeroPrincipalParaMostrar, resolverNumerosEmergencia } from "@/content/emergencia";
import { OPCIONES_PAIS } from "@/components/solicitar-v2/respuestas";
import { PAIS_NO_ENCONTRADO_PARAM, RUTAS_QUE_HONRAN_PAIS, numeroDelShellPara, paisDeParametroSeguro, rutaHonraPais } from "../numero-del-shell";

const principal = (c: string) => numeroPrincipalParaMostrar(resolverNumerosEmergencia(c));

describe("numeroDelShellPara: rutas que honran ?pais=", () => {
  it("declara /sos y /solicitar", () => {
    expect([...RUTAS_QUE_HONRAN_PAIS]).toEqual(["/sos", "/solicitar"]);
    expect(rutaHonraPais("/solicitar")).toBe(true);
    expect(rutaHonraPais("/sos/cerca")).toBe(true);
    expect(rutaHonraPais("/solicitarx")).toBe(false);
  });
  it("/solicitar con México ofrece el número del registro, nunca el 123", () => {
    expect(numeroDelShellPara("/solicitar", "MX")).toBe(principal("MX"));
    expect(numeroDelShellPara("/solicitar", "MX")).not.toBe("123");
  });
  it("sin país o con CO sigue en 123", () => {
    expect(numeroDelShellPara("/solicitar", null)).toBe("123");
    expect(numeroDelShellPara("/solicitar", "CO")).toBe("123");
  });
  it("código no registrado => 112", () => {
    expect(numeroDelShellPara("/solicitar", PAIS_NO_ENCONTRADO_PARAM)).toBe("112");
  });
  it("/sos igual que antes; fuera de las rutas declaradas el parámetro no significa nada", () => {
    expect(numeroDelShellPara("/sos", "MX")).toBe(principal("MX"));
    expect(numeroDelShellPara("/mapa", "MX")).toBe("123");
  });
  it("INVARIANTE shell == asistente: para cada país de la lista distinto de CO", () => {
    for (const o of OPCIONES_PAIS.filter((p) => p.codigo !== "CO")) {
      const n = numeroDelShellPara("/solicitar", o.codigo);
      expect(n, o.codigo).toBe(principal(o.codigo));
      expect(n, o.codigo).not.toBe("123");
    }
  });
});

describe("paisDeParametroSeguro / numeroDelShellPara: ?pais= mal formado falla cerrado", () => {
  const MALOS = ["MEX", "México", " MX", "M1", "", "<script>", "mx ", "1", "ZZ", "XX"];
  it.each(MALOS)("'%s' en /solicitar nunca ofrece el 123", (valor) => {
    expect(numeroDelShellPara("/solicitar", valor)).not.toBe("123");
  });
  it.each(["MEX", "México", " MX", "M1", "", "<script>"])("'%s' (inválido) se normaliza a XX", (valor) => {
    expect(paisDeParametroSeguro(valor)).toBe("XX");
  });
  it("ausente, CO y co siguen siendo Colombia (123)", () => {
    expect(numeroDelShellPara("/solicitar", null)).toBe("123");
    expect(numeroDelShellPara("/solicitar", "CO")).toBe("123");
    expect(numeroDelShellPara("/solicitar", "co")).toBe("123");
    expect(paisDeParametroSeguro(undefined)).toBe("CO");
  });
  it("varios valores: manda el primero y nunca se cae al 123 si no es CO", () => {
    expect(paisDeParametroSeguro(["MX", "CO"])).toBe("MX");
    expect(paisDeParametroSeguro([])).toBe("XX");
  });
});
