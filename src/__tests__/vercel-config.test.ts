import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PRESUPUESTO_MS } from "@/core/mantenimiento";

/**
 * Guarda de la configuración de despliegue. vercel.json y la ruta del cron se escriben a mano en
 * dos sitios; si divergen, el fallo aparece en producción (el cron no corre, o corta la purga a
 * mitad) y nadie lo ve. Aquí lo tribal se vuelve build roja.
 */

const RAIZ = join(__dirname, "..", "..");
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

interface VercelJson {
  framework?: string;
  regions?: string[];
  functions?: Record<string, { maxDuration?: number }>;
  crons?: Array<{ path: string; schedule: string }>;
}
const vercel = JSON.parse(leer("vercel.json")) as VercelJson;

/** Archivo de la ruta App Router que atiende un path de cron (`/api/cron/x` → route.ts). */
const archivoDeRuta = (path: string) => `src/app${path}/route.ts`;

describe("vercel.json", () => {
  it("declara Next.js y una única región", () => {
    expect(vercel.framework).toBe("nextjs");
    // Una sola región: las lambdas deben estar junto a la BD de Neon; varias regiones añadirían
    // latencia cruzada en cada consulta.
    expect(vercel.regions).toHaveLength(1);
  });

  it("el cron de purga apunta a una ruta que existe y se invoca como máximo una vez al día", () => {
    const cron = vercel.crons?.find((c) => c.path === "/api/cron/purga");
    expect(cron, "falta el cron de purga").toBeDefined();
    expect(existsSync(join(RAIZ, archivoDeRuta(cron!.path)))).toBe(true);

    // Minuto y hora fijos y el resto "* * *": una vez al día. En plan Hobby Vercel solo acepta eso
    // y rechaza el despliegue entero con una expresión más frecuente. Si se pasa a Pro y se quiere
    // más frecuencia, se cambia esta guarda junto con vercel.json (decisión consciente).
    const [minuto, hora, ...resto] = cron!.schedule.split(/\s+/);
    expect(resto).toEqual(["*", "*", "*"]);
    expect(minuto).toMatch(/^\d{1,2}$/);
    expect(hora).toMatch(/^\d{1,2}$/);
  });

  it("todas las rutas de cron de src/app/api/cron están agendadas", () => {
    // Una ruta de cron nueva sin entrada en vercel.json nunca se ejecutaría: nadie lo notaría.
    const enDisco = readdirSync(join(RAIZ, "src/app/api/cron"), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => `/api/cron/${d.name}`);
    const agendadas = (vercel.crons ?? []).map((c) => c.path);
    expect(agendadas.sort()).toEqual(enDisco.sort());
  });

  it("maxDuration de vercel.json coincide con el export de la ruta y cubre el presupuesto de la purga", () => {
    const archivo = archivoDeRuta("/api/cron/purga");
    const enJson = vercel.functions?.[archivo]?.maxDuration;
    expect(enJson, `vercel.json debe fijar maxDuration de ${archivo}`).toBeTypeOf("number");

    const enRuta = /export const maxDuration = (\d+);/.exec(leer(archivo));
    expect(enRuta, "la ruta debe exportar maxDuration como literal").not.toBeNull();
    expect(enJson).toBe(Number(enRuta![1]));
    expect(PRESUPUESTO_MS).toBeLessThan(enJson! * 1000);
  });
});

describe(".gitignore", () => {
  /** `git check-ignore -q`: 0 = ignorado, 1 = no ignorado. Nunca toca el contenido del archivo. */
  function ignorado(ruta: string): boolean {
    const r = spawnSync("git", ["check-ignore", "-q", ruta], { cwd: RAIZ });
    if (r.error) throw r.error;
    return r.status === 0;
  }

  const hayGit = (() => {
    try {
      execFileSync("git", ["rev-parse", "--git-dir"], { cwd: RAIZ, stdio: "ignore" });
      return true;
    } catch {
      return false;
    }
  })();

  it.runIf(hayGit)("ignora los archivos de entorno con secretos y versiona la plantilla", () => {
    for (const secreto of [".env", ".env.local", ".env.production", ".env.production.local"]) {
      expect(ignorado(secreto), `${secreto} debe estar ignorado`).toBe(true);
    }
    expect(ignorado(".env.example"), ".env.example debe poder versionarse").toBe(false);
  });

  it.runIf(hayGit)("ignora los artefactos generados de TypeScript y de pruebas", () => {
    for (const generado of ["tsconfig.tsbuildinfo", "next-env.d.ts", "coverage/index.html", "playwright-report/index.html", "test-results/x"]) {
      expect(ignorado(generado), `${generado} debe estar ignorado`).toBe(true);
    }
  });
});
