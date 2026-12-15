import { describe, it, expect } from "vitest";
import { crearLogger, requestIdDe, type NivelLog } from "../log";

function capturar() {
  const lineas: { nivel: NivelLog; obj: Record<string, unknown>; raw: string }[] = [];
  const logger = crearLogger((nivel, raw) => lineas.push({ nivel, raw, obj: JSON.parse(raw) }));
  return { logger, lineas };
}

describe("log", () => {
  it("emite JSON con nivel, evento y timestamp", () => {
    const { logger, lineas } = capturar();
    logger.warn("caso.tomado", { casoId: "abc" });
    expect(lineas[0].nivel).toBe("warn");
    expect(lineas[0].obj).toMatchObject({ nivel: "warn", evento: "caso.tomado", casoId: "abc" });
    expect(typeof lineas[0].obj.ts).toBe("string");
  });

  it("no deja que los campos pisen nivel o evento", () => {
    const { logger, lineas } = capturar();
    logger.info("real", { evento: "falso", nivel: "error" });
    expect(lineas[0].obj).toMatchObject({ evento: "real", nivel: "info" });
  });

  it("INVARIANTE: las claves sensibles nunca salen, ni anidadas ni en arrays", () => {
    const { logger, lineas } = capturar();
    const secretos = ["3001234567", "Calle 1 # 2-3", "Juana Pérez", "necesito agua en mi casa", "a@b.co", "s3cr3to"];
    logger.info("x", {
      telefono: secretos[0],
      direccion: secretos[1],
      nombre: secretos[2],
      textoOriginal: secretos[3],
      cuerpo: { mensaje: "hola" },
      email: secretos[4],
      password: secretos[5],
      anidado: { Teléfono: secretos[0], profundo: [{ texto_original: secretos[3] }] },
      "x-token": "no-es-clave-sensible-exacta",
    });
    for (const s of secretos) expect(lineas[0].raw).not.toContain(s);
    expect(lineas[0].raw).not.toContain("hola");
    expect(lineas[0].obj.telefono).toBe("[redactado]");
  });

  it("los errores se reducen a name y code, sin message ni stack", () => {
    const { logger, lineas } = capturar();
    const err = Object.assign(new Error("Unique constraint failed on telefono=3001234567"), { code: "P2002" });
    logger.error("db.fallo", { err });
    expect(lineas[0].obj.err).toEqual({ name: "Error", code: "P2002" });
    expect(lineas[0].raw).not.toContain("3001234567");
    expect(lineas[0].raw).not.toContain("stack");
  });

  it("un 'err' que no es Error (string/objeto) se omite", () => {
    const { logger, lineas } = capturar();
    logger.error("x", { err: "falló para 3001234567", error: { message: "3001234567" } });
    expect(lineas[0].raw).not.toContain("3001234567");
  });

  it("un Error bajo una clave cualquiera tampoco se serializa crudo", () => {
    const { logger, lineas } = capturar();
    logger.error("x", { causa: new TypeError("dato 3001234567") });
    expect(lineas[0].obj.causa).toEqual({ name: "TypeError" });
  });

  it("tolera referencias circulares y profundidad excesiva sin lanzar", () => {
    const { logger, lineas } = capturar();
    const a: Record<string, unknown> = {};
    a.self = a;
    expect(() => logger.info("x", { a })).not.toThrow();
    expect(lineas).toHaveLength(1);
  });

  it("conPeticion añade requestId desde x-vercel-id", () => {
    const { logger, lineas } = capturar();
    const req = new Request("http://localhost/x", { headers: { "x-vercel-id": "gru1::abc-123" } });
    logger.conPeticion(req).info("x");
    expect(lineas[0].obj.requestId).toBe("gru1::abc-123");
    expect(requestIdDe(new Request("http://localhost/x"))).toBeUndefined();
  });

  it("si el destino falla, no propaga la excepción", () => {
    const logger = crearLogger(() => {
      throw new Error("stdout cerrado");
    });
    expect(() => logger.info("x")).not.toThrow();
  });
});
