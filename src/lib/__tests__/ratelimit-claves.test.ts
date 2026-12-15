import { describe, it, expect, vi } from "vitest";
import { acotarClave, CLAVE_MAX_LONGITUD, esTokenSeguimientoValido } from "../ratelimit-claves";
import { consumirLimite, _fijarLimitador } from "../ratelimit";
import { derivarTokenSeguimiento, generarToken } from "../token";

describe("formato del token de seguimiento", () => {
  it("lo que emite generarToken() y derivarTokenSeguimiento() siempre es válido (ancla el formato)", () => {
    for (let i = 0; i < 50; i++) expect(esTokenSeguimientoValido(generarToken())).toBe(true);
    expect(esTokenSeguimientoValido(derivarTokenSeguimiento("clave-idempotencia", "s".repeat(32)))).toBe(true);
  });

  it.each(["", "tok", "a".repeat(42), "a".repeat(44), `${"a".repeat(42)}=`, `${"a".repeat(42)}/`, `${"a".repeat(42)}\n`])(
    "rechaza %j",
    (malo) => expect(esTokenSeguimientoValido(malo)).toBe(false),
  );
});

describe("acotarClave", () => {
  it("deja intactas las claves normales", () => {
    expect(acotarClave("login:ip:203.0.113.1")).toBe("login:ip:203.0.113.1");
    expect(acotarClave("x".repeat(CLAVE_MAX_LONGITUD))).toHaveLength(CLAVE_MAX_LONGITUD);
  });

  it("resume a tamaño fijo y de forma determinista una clave larga o con caracteres de control", () => {
    const larga = `login:email:${"a".repeat(1_000_000)}@x.co`;
    const r = acotarClave(larga);
    expect(r).toMatch(/^h:[0-9a-f]{64}$/);
    expect(acotarClave(larga)).toBe(r);
    expect(acotarClave(`${larga}b`)).not.toBe(r);
    expect(acotarClave("a\nb")).toMatch(/^h:/);
    expect(acotarClave("con espacio")).toMatch(/^h:/);
  });

  it("consumirLimite nunca entrega al adaptador una clave de más de 128 caracteres", async () => {
    const consumir = vi.fn().mockResolvedValue({ permitido: true, restantes: 1, reinicioEn: Date.now() + 1000 });
    _fijarLimitador({ consumir });
    try {
      await consumirLimite({ clave: `login:email:${"a".repeat(10_000)}`, maximo: 5, ventanaMs: 1000, alFallar: "cerrar", ambito: "t" });
      expect(consumir.mock.calls[0]![0].length).toBeLessThanOrEqual(CLAVE_MAX_LONGITUD + 2);
    } finally {
      _fijarLimitador(null);
    }
  });
});
