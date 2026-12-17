import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ANCHO_MAXIMO_CELULAR_PX } from "@/components/AvisoPlegable";

/**
 * El corte "celular" del chrome superior (DEMO, barra del 123, SIMULACRO) se escribe como literal de
 * Tailwind en cuatro archivos, porque Tailwind solo genera lo que lee como texto. Una sola fuente de
 * verdad es la constante `ANCHO_MAXIMO_CELULAR_PX`; este test la ata a los literales: si un archivo
 * usa otro número, la CI falla en vez de dejar una franja de pantalla con un aviso a medio plegar.
 */
const ARCHIVOS = [
  "src/components/AvisoPlegable.tsx",
  "src/components/DemoBanner.tsx",
  "src/components/SimulacroBanner.tsx",
  "src/components/shell-v2/BarraEmergencia.tsx",
] as const;

const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");
/** `max-[480px]` y también sus variantes con prefijo (`not-max-[480px]`), no `min-[...]` de otros usos. */
const CORTES = /(?<![\w-])(?:not-)?(max|min)-\[(\d+(?:\.\d+)?)px\]/g;

describe("corte de celular del chrome superior: un solo número", () => {
  it.each(ARCHIVOS)("%s solo usa cortes max con el ancho de la constante y ningún min-[Npx] propio", (ruta) => {
    const usos = [...leer(ruta).matchAll(CORTES)].map((m) => ({ tipo: m[1], px: Number(m[2]) }));
    for (const u of usos) {
      expect(u.tipo, `${ruta}: use \`max-[${ANCHO_MAXIMO_CELULAR_PX}px]\` (o su complemento \`not-max-\`), no min-[${u.px}px]`).toBe("max");
      expect(u.px, ruta).toBe(ANCHO_MAXIMO_CELULAR_PX);
    }
  });

  it("el escaneo ve los cortes (no es vacuo) y cada archivo, salvo el que solo los documenta, usa al menos uno", () => {
    const porArchivo = ARCHIVOS.map((r) => [...leer(r).matchAll(CORTES)].length);
    expect(porArchivo.every((n) => n > 0)).toBe(true);
  });

  it("el detector atrapa un corte distinto (no es un test que nunca falla)", () => {
    const malo = 'className="max-[479px]:hidden min-[481px]:block"';
    expect([...malo.matchAll(CORTES)].map((m) => `${m[1]}${m[2]}`)).toEqual(["max479", "min481"]);
  });
});
