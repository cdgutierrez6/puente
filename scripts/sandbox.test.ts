// Pruebas de las partes puras del sandbox (sin Docker). Por qué existen: el compose del sandbox
// es la frontera que impide que arrastre una base o llave reales; si alguien la debilita, el
// build se pone rojo en vez de enterarnos en una demo pública.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { construirEntornoCompose, generarSecretos, parsearArgumentos, UsoInvalidoError, verificarComposeSandbox } from "./sandbox";

describe("docker-compose.sandbox.yml", () => {
  it("cumple todas las garantías de aislamiento", () => {
    const texto = readFileSync("docker-compose.sandbox.yml", "utf8");
    expect(verificarComposeSandbox(texto)).toEqual([]);
  });

  it("detecta un compose que hereda variables reales", () => {
    const malo = "name: puente-sandbox\nservices:\n  app:\n    environment:\n      DATABASE_URL: ${DATABASE_URL}\n";
    expect(verificarComposeSandbox(malo).length).toBeGreaterThan(0);
  });
});

describe("secretos y entorno", () => {
  it("genera secretos con longitud suficiente y distintos entre sí", () => {
    const s = generarSecretos();
    expect(s.SANDBOX_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
    expect(s.SANDBOX_COORD_PASSWORD.length).toBeGreaterThanOrEqual(12);
    expect(new Set(Object.values(s)).size).toBe(3);
  });

  it("no deja pasar DATABASE_URL, ANTHROPIC_API_KEY ni PUENTE_MODO del operador", () => {
    const entorno = construirEntornoCompose(
      { PATH: "/bin", DATABASE_URL: "postgresql://real", ANTHROPIC_API_KEY: "sk-real", PUENTE_MODO: "produccion" },
      generarSecretos(),
      { puerto: 3100 },
    );
    expect(entorno.PATH).toBe("/bin");
    expect(entorno.DATABASE_URL).toBeUndefined();
    expect(entorno.ANTHROPIC_API_KEY).toBeUndefined();
    expect(entorno.PUENTE_MODO).toBeUndefined();
    expect(entorno.SANDBOX_BIND).toBe("127.0.0.1");
  });
});

describe("parsearArgumentos", () => {
  it("acepta un comando y un TTL válidos", () => {
    expect(parsearArgumentos(["iniciar", "--ttl-horas", "24"])).toMatchObject({ comando: "iniciar", ttlHoras: 24, puerto: 3100 });
  });
  it.each([[["borrar"]], [["iniciar", "--ttl-horas", "0"]], [["iniciar", "--ttl-horas", "9999"]], [["iniciar", "--x"]]])("rechaza %j", (argv) => {
    expect(() => parsearArgumentos(argv)).toThrow(UsoInvalidoError);
  });
  it("rechaza un puerto privilegiado", () => {
    expect(() => parsearArgumentos(["estado"], { SANDBOX_PUERTO: "80" })).toThrow(UsoInvalidoError);
  });
});
