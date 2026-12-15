import { describe, it, expect } from "vitest";
import { evaluarUrlDeTest, exigirBdDeTest } from "./guardaBd";

const URL_SEGURA = "postgresql://u:secreto-123@localhost:5438/puente_test?schema=public";

describe("guarda de BD de pruebas", () => {
  it("acepta localhost con nombre que contiene 'test'", () => {
    expect(evaluarUrlDeTest(URL_SEGURA)).toEqual({ segura: true });
    expect(evaluarUrlDeTest("postgresql://u:p@127.0.0.1:5432/TEST_db")).toEqual({ segura: true });
  });

  it("rechaza una BD cuyo nombre no contiene 'test' (la de desarrollo)", () => {
    expect(evaluarUrlDeTest("postgresql://puente:puente@localhost:5436/puente?schema=public")).toEqual({
      segura: false,
      motivo: "NOMBRE_SIN_TEST",
    });
  });

  it("rechaza un host remoto aunque el nombre sea de test, salvo en CI", () => {
    const remota = "postgresql://u:p@db.ejemplo.com:5432/puente_test";
    expect(evaluarUrlDeTest(remota)).toEqual({ segura: false, motivo: "HOST_NO_LOCAL" });
    expect(evaluarUrlDeTest(remota, { CI: "false" })).toEqual({ segura: false, motivo: "HOST_NO_LOCAL" });
    expect(evaluarUrlDeTest(remota, { CI: "true" })).toEqual({ segura: true });
  });

  it("en CI el nombre sigue siendo obligatorio", () => {
    expect(evaluarUrlDeTest("postgresql://u:p@db.ejemplo.com/produccion", { CI: "true" })).toEqual({
      segura: false,
      motivo: "NOMBRE_SIN_TEST",
    });
  });

  it("rechaza URL vacía o malformada", () => {
    expect(evaluarUrlDeTest("")).toEqual({ segura: false, motivo: "URL_INVALIDA" });
    expect(evaluarUrlDeTest("no es una url")).toEqual({ segura: false, motivo: "URL_INVALIDA" });
  });

  it("exigirBdDeTest lanza sin imprimir la URL ni sus credenciales", () => {
    const peligrosa = "postgresql://admin:clave-super-secreta@db.prod.ejemplo.com:5432/produccion";
    let mensaje = "";
    try {
      exigirBdDeTest(peligrosa);
    } catch (e) {
      mensaje = (e as Error).message;
    }
    expect(mensaje).toContain("abortados");
    expect(mensaje).not.toContain("clave-super-secreta");
    expect(mensaje).not.toContain("db.prod.ejemplo.com");
    expect(() => exigirBdDeTest(URL_SEGURA)).not.toThrow();
  });
});
