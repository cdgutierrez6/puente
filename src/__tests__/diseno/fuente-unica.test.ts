import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { URL_REPOSITORIO, URL_SPONSORS, urlEnRepo } from "@/content/enlaces-proyecto";
import {
  CLAVES_DEL_CASO,
  CLAVE_SEGUIMIENTO,
  CLAVE_ULTIMO_CASO,
  olvidarCasoEnEsteTelefono,
} from "@/lib/almacen-seguimiento";
import { MONTOS_SPONSORS_USD } from "@/content/apoyo";
import { SRC, relativa, sinComentarios } from "./utiles";

/**
 * INVARIANTE (REGLA #9, una sola fuente de verdad): las URLs del proyecto y las claves del
 * almacén local se escriben UNA vez. Si vuelven a aparecer literales, este test falla y dice dónde.
 *
 * DEUDA CONOCIDA (trinquete, solo puede ENCOGER): archivos que siguen con literal propio porque
 * pertenecen a otras tareas y no se tocaron en esta (R3.1). Cuando uno se migra, el test "la
 * deuda sigue siendo real" obliga a quitarlo de la lista.
 */
const LITERALES = {
  repositorio: "github.com/cdgutierrez6/puente",
  sponsors: "github.com/sponsors/cdgutierrez6",
  ultimoCaso: '"puente:ultimo-caso"',
  seguimiento: '"puente:seguimiento"',
} as const;

const DUENOS: Record<keyof typeof LITERALES, string[]> = {
  repositorio: ["src/content/enlaces-proyecto.ts"],
  sponsors: ["src/content/enlaces-proyecto.ts"],
  ultimoCaso: ["src/lib/almacen-seguimiento.ts"],
  seguimiento: ["src/lib/almacen-seguimiento.ts"],
};

/** Literales que aún no se migraron (otras tareas). Migrar = importar y borrar de esta lista. */
const DEUDA: Record<keyof typeof LITERALES, string[]> = {
  repositorio: ["src/content/hoja-de-ruta.ts"],
  sponsors: [],
  ultimoCaso: ["src/components/solicitar-v2/enviar.ts", "src/components/solicitar/FormularioSolicitud.tsx"],
  seguimiento: [
    "src/components/solicitar-v2/enviar.ts",
    "src/components/solicitar/FormularioSolicitud.tsx",
    "src/components/shell-v2/navegacion.ts",
  ],
};

function fuentes(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    if (statSync(ruta).isDirectory()) return n === "__tests__" || n === "node_modules" ? [] : fuentes(ruta);
    return /\.(ts|tsx)$/.test(n) && !/\.test\.tsx?$/.test(n) ? [ruta] : [];
  });
}

const codigo = fuentes(SRC).map((ruta) => ({ ruta: relativa(ruta), texto: sinComentarios(readFileSync(ruta, "utf8")) }));
const donde = (literal: string) => codigo.filter((f) => f.texto.includes(literal)).map((f) => f.ruta).sort();

describe.each(Object.keys(LITERALES) as (keyof typeof LITERALES)[])("fuente única: %s", (clave) => {
  it("solo el dueño y la deuda conocida lo escriben a mano", () => {
    const permitidos = new Set([...DUENOS[clave], ...DEUDA[clave]]);
    expect(donde(LITERALES[clave]).filter((r) => !permitidos.has(r))).toEqual([]);
  });

  it("el dueño sí lo define", () => {
    expect(donde(LITERALES[clave])).toEqual(expect.arrayContaining(DUENOS[clave]));
  });

  it.each(DEUDA[clave].map((r) => [r]))("la deuda sigue siendo real en %s (si ya migró, quítalo de DEUDA)", (ruta) => {
    expect(donde(LITERALES[clave])).toContain(ruta);
  });
});

describe("enlaces del proyecto", () => {
  it("los enlaces a archivos usan HEAD, nunca master ni main", () => {
    expect(urlEnRepo("LICENSE")).toBe(`${URL_REPOSITORIO}/blob/HEAD/LICENSE`);
    expect(urlEnRepo("/data/fondos.csv")).toBe(`${URL_REPOSITORIO}/blob/HEAD/data/fondos.csv`);
    expect(codigo.filter((f) => /\/blob\/(master|main)\//.test(f.texto)).map((f) => f.ruta)).toEqual([]);
  });

  it("Sponsors es una URL de github.com/sponsors y los montos 3/10/25 siguen (solo se añade)", () => {
    expect(URL_SPONSORS).toMatch(/^https:\/\/github\.com\/sponsors\//);
    expect(MONTOS_SPONSORS_USD).toEqual([3, 10, 25]);
  });
});

describe("claves del almacén de seguimiento", () => {
  it("son distintas y con prefijo del proyecto", () => {
    expect(CLAVE_ULTIMO_CASO).not.toBe(CLAVE_SEGUIMIENTO);
    for (const c of CLAVES_DEL_CASO) expect(c).toMatch(/^puente:/);
  });

  it("'borrar este caso de este teléfono' quita las dos claves y nada más", () => {
    const removeItem = vi.fn();
    olvidarCasoEnEsteTelefono({ removeItem });
    expect(removeItem.mock.calls.map((c) => c[0]).sort()).toEqual([CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO].sort());
  });
});
