import { describe, expect, it } from "vitest";
import { TOKEN_EJEMPLO_SOLO_LECTURA } from "@/core/demo/caso-ejemplo";
import { rutaDesdeEntrada } from "../ruta-desde-entrada";

const RUTA = `/seguimiento/${TOKEN_EJEMPLO_SOLO_LECTURA}`;

describe("rutaDesdeEntrada", () => {
  it.each([
    TOKEN_EJEMPLO_SOLO_LECTURA,
    `  ${TOKEN_EJEMPLO_SOLO_LECTURA}\n`,
    `https://ejemplo.invalid${RUTA}`,
    `${RUTA}?utm=1#abajo`,
    `Mi caso: https://ejemplo.invalid${RUTA}.`,
  ])("acepta el código o el enlace pegado: %j", (entrada) => {
    expect(rutaDesdeEntrada(entrada)).toBe(RUTA);
  });

  it.each(["", "hola", "../../panel", "https://ejemplo.invalid/panel", "codigo con espacios dentro 123", "a".repeat(201), "/seguimiento/corto", RUTA.slice(0, -13), `${TOKEN_EJEMPLO_SOLO_LECTURA}a`])(
    "rechaza lo que no tiene forma de código: %j",
    (entrada) => {
      expect(rutaDesdeEntrada(entrada)).toBeNull();
    },
  );
});
