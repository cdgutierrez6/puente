import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Límite del plan Hobby de Vercel: máximo 2 cron jobs por cuenta y cada uno, como mucho UNA vez al
 * día (una expresión que corra más seguido hace fallar el despliegue). Este test lo convierte en
 * build roja antes de que lo descubra Vercel al desplegar. Si se pasa a Pro, se sube el tope aquí
 * a propósito y no por accidente.
 */
const MAXIMO_CRONS_HOBBY = 2;

interface ConfigVercel {
  functions: Record<string, { maxDuration: number }>;
  crons: { path: string; schedule: string }[];
}

const raiz = join(__dirname, "..", "..", "..", "..");
const config = JSON.parse(readFileSync(join(raiz, "vercel.json"), "utf-8")) as ConfigVercel;

/** Diaria = minuto y hora fijos y los otros tres campos en "*". */
const ES_DIARIA = /^\d{1,2} \d{1,2} \* \* \*$/;

describe("vercel.json: crons dentro del límite de Hobby", () => {
  it(`declara como mucho ${MAXIMO_CRONS_HOBBY} crons`, () => {
    expect(config.crons.length).toBeLessThanOrEqual(MAXIMO_CRONS_HOBBY);
  });

  it("cada cron corre a lo sumo una vez al día", () => {
    for (const c of config.crons) expect(c.schedule, c.path).toMatch(ES_DIARIA);
  });

  it("incluye el reinicio nocturno del demo, de madrugada en Colombia (08:00 UTC = 03:00 COT)", () => {
    const reinicio = config.crons.find((c) => c.path === "/api/cron/reinicio-demo");
    expect(reinicio?.schedule).toBe("0 8 * * *");
  });

  it("cada cron apunta a una ruta que existe y declara su maxDuration", () => {
    for (const c of config.crons) {
      const archivo = `src/app${c.path}/route.ts`;
      expect(() => readFileSync(join(raiz, archivo)), archivo).not.toThrow();
      expect(config.functions[archivo]?.maxDuration, archivo).toBeGreaterThan(0);
    }
  });

  it("el maxDuration de vercel.json coincide con el literal de la ruta de reinicio", () => {
    const fuente = readFileSync(join(raiz, "src/app/api/cron/reinicio-demo/route.ts"), "utf-8");
    const m = /export const maxDuration = (\d+);/.exec(fuente);
    expect(Number(m?.[1])).toBe(config.functions["src/app/api/cron/reinicio-demo/route.ts"].maxDuration);
  });
});
