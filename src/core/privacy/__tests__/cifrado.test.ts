import { describe, it, expect } from "vitest";
import { randomBytes } from "node:crypto";
import {
  aadPii,
  cifrar,
  cifrarOpcional,
  configDesdeValores,
  crearCifrador,
  descifrar,
  descifrarOpcional,
  esSobreCifrado,
  CifradoError,
  type ConfigCifrado,
} from "../cifrado";

const CLAVE_A = Buffer.alloc(32, 0x11);
const CLAVE_B = Buffer.alloc(32, 0x22);
const config = (kidActivo: string, claves: Record<string, Buffer> = { k1: CLAVE_A }): ConfigCifrado => ({
  claves: new Map(Object.entries(claves)),
  kidActivo,
});
const AAD = aadPii("caso_contacto", "telefono", "11111111-1111-4111-8111-111111111111");
const codigoDe = (fn: () => unknown) => {
  try {
    fn();
  } catch (e) {
    return e instanceof CifradoError ? e.codigo : `otro:${String(e)}`;
  }
  return "no-lanzó";
};

/** Cambia un carácter del segmento `idx` del sobre por otro distinto del mismo alfabeto. */
function alterarSegmento(sobre: string, idx: number): string {
  const partes = sobre.split(".");
  const s = partes[idx];
  const mitad = Math.floor(s.length / 2);
  partes[idx] = s.slice(0, mitad) + (s[mitad] === "A" ? "B" : "A") + s.slice(mitad + 1);
  return partes.join(".");
}

describe("sobre v1.<kid>.<iv>.<tag>.<ct>", () => {
  it("roundtrip, incluido texto con tildes, emoji y vacío", () => {
    for (const plano of ["3009998877", "Calle 5 #4-3, Mocoa ñandú 🚨", ""]) {
      const sobre = cifrar(plano, AAD, config("k1"));
      expect(descifrar(sobre, AAD, config("k1"))).toBe(plano);
    }
  });

  it("tiene la forma v1.kid.iv(12B).tag(16B).ct y NO contiene el plano", () => {
    const sobre = cifrar("3009998877", AAD, config("k1"));
    const [v, kid, iv, tag, ct] = sobre.split(".");
    expect([v, kid]).toEqual(["v1", "k1"]);
    expect(Buffer.from(iv, "base64url")).toHaveLength(12);
    expect(Buffer.from(tag, "base64url")).toHaveLength(16);
    expect(ct.length).toBeGreaterThan(0);
    expect(sobre).not.toContain("3009998877");
    expect(esSobreCifrado(sobre)).toBe(true);
  });

  it("IV distinto en dos cifrados del MISMO plano (y por tanto sobres distintos)", () => {
    const a = cifrar("mismo", AAD, config("k1"));
    const b = cifrar("mismo", AAD, config("k1"));
    expect(a.split(".")[2]).not.toBe(b.split(".")[2]);
    expect(a).not.toBe(b);
  });

  it("vector con clave fija: un sobre generado con esta implementación sigue descifrando (regresión de formato)", () => {
    // Vector calculado con node:crypto directo (no con este módulo). Congelado a propósito: si cambia el formato o el AAD, los datos ya guardados dejarían de leerse.
    const sobre = "v1.k1.AAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAA.AAAA";
    expect(esSobreCifrado(sobre)).toBe(true);
    // Con tag/ct de ceros no autentica: lo que se fija es que falla CERRADO, no que devuelva basura.
    expect(codigoDe(() => descifrar(sobre, AAD, config("k1")))).toBe("AUTENTICACION_FALLIDA");

    const vector = "v1.k1.AAECAwQFBgcICQoL.1x28e6nXHpzv03GeBp2M4A.L226euWIt3XpLg";
    const plano = descifrar(vector, "t.c.id", config("k1", { k1: Buffer.from(Array.from({ length: 32 }, (_, i) => i)) }));
    expect(plano).toBe("hola mundo");
  });
});

describe("integridad: cualquier alteración lanza", () => {
  const sobre = cifrar("3009998877", AAD, config("k1"));

  it.each([
    ["ct", 4],
    ["tag", 3],
    ["iv", 2],
  ])("un carácter alterado en %s", (_n, idx) => {
    expect(codigoDe(() => descifrar(alterarSegmento(sobre, idx), AAD, config("k1")))).toBe("AUTENTICACION_FALLIDA");
  });

  it("AAD de otra fila, otra columna u otra tabla", () => {
    for (const aad of [
      aadPii("caso_contacto", "telefono", "22222222-2222-4222-8222-222222222222"),
      aadPii("caso_contacto", "nombre", "11111111-1111-4111-8111-111111111111"),
      aadPii("relay_message", "telefono", "11111111-1111-4111-8111-111111111111"),
    ]) {
      expect(codigoDe(() => descifrar(sobre, aad, config("k1")))).toBe("AUTENTICACION_FALLIDA");
    }
  });

  it("clave equivocada bajo el mismo kid", () => {
    expect(codigoDe(() => descifrar(sobre, AAD, config("k1", { k1: CLAVE_B })))).toBe("AUTENTICACION_FALLIDA");
  });

  it("kid desconocido falla cerrado (no prueba otras claves)", () => {
    expect(codigoDe(() => descifrar(sobre, AAD, config("k2", { k2: CLAVE_A })))).toBe("KID_DESCONOCIDO");
  });

  it("kid activo ausente de la configuración no cifra", () => {
    expect(codigoDe(() => cifrar("x", AAD, config("fantasma")))).toBe("KID_DESCONOCIDO");
  });

  it("basura que no es sobre → SOBRE_INVALIDO", () => {
    for (const malo of ["", "3009998877", "v2.k1.a.b.c", "v1.k1.corto.corto.x"]) {
      expect(codigoDe(() => descifrar(malo, AAD, config("k1")))).toBe("SOBRE_INVALIDO");
    }
  });

  it("los mensajes de error no contienen el plano ni la clave", () => {
    try {
      descifrar(alterarSegmento(sobre, 4), AAD, config("k1"));
    } catch (e) {
      expect(String((e as Error).message)).not.toContain("3009998877");
      expect(String((e as Error).message)).not.toContain(CLAVE_A.toString("base64"));
    }
  });
});

describe("rotación de claves", () => {
  const ambas = { k1: CLAVE_A, k2: CLAVE_B };

  it("se descifra con el kid del sobre y se cifra con el activo", () => {
    const viejo = cifrar("dato", AAD, config("k1", ambas));
    const nuevo = cifrar("dato", AAD, config("k2", ambas));
    expect(viejo.split(".")[1]).toBe("k1");
    expect(nuevo.split(".")[1]).toBe("k2");
    // Con k2 activo, el sobre viejo (k1) sigue legible mientras k1 siga configurada.
    expect(descifrar(viejo, AAD, config("k2", ambas))).toBe("dato");
    expect(descifrar(nuevo, AAD, config("k2", ambas))).toBe("dato");
  });

  it("retirar k1 de la configuración hace ilegibles sus sobres (falla cerrado)", () => {
    const viejo = cifrar("dato", AAD, config("k1", ambas));
    expect(codigoDe(() => descifrar(viejo, AAD, config("k2", { k2: CLAVE_B })))).toBe("KID_DESCONOCIDO");
  });
});

describe("Cifrador (lo que consumen los servicios)", () => {
  it("con claves: cifra, descifra y deja pasar dato legado en claro (migración perezosa)", () => {
    const c = crearCifrador(config("k1"));
    expect(c.activo).toBe(true);
    expect(c.descifrar("3001112233", AAD)).toBe("3001112233");
    expect(c.descifrar("v1.2 de la calle", AAD)).toBe("v1.2 de la calle"); // parece versión, no es sobre
    expect(c.descifrar(c.cifrar("x", AAD), AAD)).toBe("x");
  });

  it("sin claves (demo): cifrar es identidad, pero un sobre ya existente NO se devuelve como si nada", () => {
    const sin = crearCifrador(null);
    expect(sin.activo).toBe(false);
    expect(sin.cifrar("abc", AAD)).toBe("abc");
    const sobre = cifrar("abc", AAD, config("k1"));
    expect(codigoDe(() => sin.descifrar(sobre, AAD))).toBe("KID_DESCONOCIDO");
  });

  it("variantes opcionales conservan null", () => {
    const c = crearCifrador(config("k1"));
    expect(cifrarOpcional(c, null, AAD)).toBeNull();
    expect(cifrarOpcional(c, undefined, AAD)).toBeNull();
    expect(descifrarOpcional(c, null, AAD)).toBeNull();
    expect(descifrarOpcional(c, cifrarOpcional(c, "z", AAD), AAD)).toBe("z");
  });
});

describe("configDesdeValores", () => {
  const b64 = (b: Buffer) => b.toString("base64");

  it("sin PII_ENC_KEYS devuelve null (demo)", () => {
    expect(configDesdeValores(undefined, undefined)).toBeNull();
    expect(configDesdeValores("", "k1")).toBeNull();
  });

  it("parsea claves válidas", () => {
    const cfg = configDesdeValores(JSON.stringify({ k1: b64(CLAVE_A), k2: b64(randomBytes(32)) }), "k2");
    expect(cfg?.kidActivo).toBe("k2");
    expect(cfg?.claves.size).toBe(2);
  });

  it.each([
    ["JSON roto", "{no", "k1"],
    ["no es objeto", "[]", "k1"],
    ["clave de 16 bytes", JSON.stringify({ k1: b64(randomBytes(16)) }), "k1"],
    ["kid con punto", JSON.stringify({ "k.1": b64(CLAVE_A) }), "k.1"],
    ["kid activo ausente", JSON.stringify({ k1: b64(CLAVE_A) }), "k9"],
    ["sin kid activo", JSON.stringify({ k1: b64(CLAVE_A) }), undefined],
  ])("rechaza: %s", (_n, json, kid) => {
    expect(codigoDe(() => configDesdeValores(json, kid))).toBe("CONFIG_INVALIDA");
  });
});
