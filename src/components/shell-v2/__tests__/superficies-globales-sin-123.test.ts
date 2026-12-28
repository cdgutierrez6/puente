import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Complementa `tel-123-permitidos`: aquel ve el literal `tel:123`; este cierra el hueco de una
 * superficie global que interpole la constante `NUMERO_EMERGENCIA_SHELL` en `tel:${...}` (no se ve
 * como literal) y deja el 123 fijo aunque la persona esté fuera de Colombia.
 * Es lectura de texto: una superficie nueva con `tel:` que no esté en la lista o en PERMITIDOS_SIN_HOOK
 * hace fallar el último caso, para que alguien la clasifique a propósito.
 */
const RAIZ = join(process.cwd(), "src");
const leer = (r: string) => readFileSync(join(RAIZ, r), "utf8");
/** Texto sin comentarios (de bloque, JSX y de línea): solo cuenta lo que el código ejecuta. */
const codigo = (r: string) =>
  leer(r)
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/\r?\n/)
    .filter((l) => !/^\s*\/\//.test(l))
    .join("\n");

const SUPERFICIES_CON_HOOK = [
  "components/SafetyBanner.tsx",
  "components/shell-v2/BarraEmergencia.tsx",
  "components/EnlaceEmergenciaDelLugar.tsx",
  "components/vitrina/LlamadaDelHeroe.tsx",
];
/** Sin `tel:` propio: pasa el número del hook a `pestanasInferiores` (la pestaña "Llamar"). */
const SUPERFICIES_QUE_PASAN_EL_HOOK = ["components/shell-v2/BarraInferior.tsx"];
/** `navegacion.ts` no es un componente: recibe el número ya resuelto por parámetro. */
const RECIBE_NUMERO = ["components/shell-v2/navegacion.ts"];
/** Superficies sin `tel:` propio que igual no pueden fijar el 123. */
const SIN_TEL_PROPIO = ["components/DemoBanner.tsx"];

/** Solo estos importan la constante: razón junto a cada uno. */
const IMPORTAN_CONSTANTE: Record<string, string> = {
  "components/shell-v2/numero-del-shell.ts": "la define",
  "components/shell-v2/index.ts": "la reexporta",
};

function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return n === "__tests__" ? [] : fuentes(p);
    return /\.(ts|tsx)$/.test(n) ? [p] : [];
  });
}
const rel = (f: string) => relative(RAIZ, f).split(sep).join("/");

describe("superficies globales de emergencia", () => {
  it("cada una con `tel:` usa useNumeroDelShell", () => {
    for (const s of SUPERFICIES_CON_HOOK) {
      const c = codigo(s);
      expect(c, s).toContain("tel:");
      const usaHook = /useNumeroDelShell/.test(c) || /EnlaceEmergenciaDelLugar/.test(c);
      expect(usaHook, s).toBe(true);
    }
    for (const s of SUPERFICIES_QUE_PASAN_EL_HOOK) {
      const c = codigo(s);
      expect(c, s).toMatch(/useNumeroDelShell\(\)/);
      expect(c, s).toMatch(/pestanasInferiores\(\s*numero/);
    }
    for (const s of RECIBE_NUMERO) expect(codigo(s), s).toMatch(/numeroEmergencia/);
  });
  it("ninguna escribe 123 en código ni importa NUMERO_EMERGENCIA_SHELL", () => {
    for (const s of [...SUPERFICIES_CON_HOOK, ...SUPERFICIES_QUE_PASAN_EL_HOOK, ...RECIBE_NUMERO, ...SIN_TEL_PROPIO]) {
      const c = codigo(s);
      expect(c, s).not.toMatch(/\b123\b/);
      expect(c, s).not.toMatch(/NUMERO_EMERGENCIA_SHELL/);
    }
  });
  it("la constante solo la importan los módulos de la lista cerrada", () => {
    const hallados = fuentes(RAIZ)
      .filter((f) => /NUMERO_EMERGENCIA_SHELL/.test(codigo(rel(f))))
      .map(rel)
      .sort();
    expect(hallados).toEqual(Object.keys(IMPORTAN_CONSTANTE).sort());
  });
  it("todo componente con `tel:` está auditado aquí o en tel-123-permitidos", () => {
    const auditados = new Set([...SUPERFICIES_CON_HOOK, ...SUPERFICIES_QUE_PASAN_EL_HOOK, ...RECIBE_NUMERO]);
    const conTel = fuentes(join(RAIZ, "components"))
      .map(rel)
      .filter((f) => /tel:/.test(codigo(f)));
    const desconocidos = conTel.filter((f) => !auditados.has(f) && !REVISADOS_OTROS.includes(f));
    expect(desconocidos).toEqual([]);
  });
});

/** Con `tel:` pero que reciben el número por props o son Colombia-only ya cubiertos por tel-123-permitidos. */
const REVISADOS_OTROS = [
  "components/solicitar/Confirmacion.tsx",
  "components/solicitar-v2/FueraDeColombia.tsx",
  "components/sos/LineaEmergencia.tsx",
  "components/sos-atrapado/LlamarPrimero.tsx",
  "components/ui/Boton.tsx",
  "components/guias/GuiaAmenaza.tsx",
  "components/app-instalada/pantalla-sin-conexion.ts", // números del registro, país elegido por la persona
  "components/app-instalada/voz/PanelVoz.tsx", // numerosDelShellPara con el país de la pantalla, nombrado
];
