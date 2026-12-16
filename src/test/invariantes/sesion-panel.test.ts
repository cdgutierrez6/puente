// Invariante de ARQUITECTURA: bajo /panel y /api/panel, el rol, la organización y la suspensión
// salen de la BD (`sesionVigente`/`operadorVigente`), nunca del JWT.
//
// Por qué es un test y no una nota: el bug se repitió tres veces (acciones, rutas API, y luego la
// página del relay y `requerirCoordinacion`) porque arreglar la instancia no impide que la
// siguiente página nueva llame `auth()` y lea `session.user.rol`. Un operador degradado o
// suspendido con token vivo (hasta 10 h) seguiría autorizado. Aquí la clase queda cerrada: una
// llamada nueva a `auth()` rompe la build y obliga a justificarla en la lista de abajo.
import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "./repo";

const ZONAS = ["src/app/panel", "src/app/api/panel"];

/**
 * Únicos archivos que pueden llamar `auth()` directamente, cada uno con su razón. Todo lo que
 * DECIDE acceso va por `sesionVigente`/`operadorVigente`; `auth()` solo es aceptable para datos
 * que no autorizan nada.
 */
const AUTH_PERMITIDO: Record<string, string> = {
  "src/app/panel/page.tsx": "solo muestra el email del JWT en la cabecera; el acceso lo decide sesionVigente() en la misma página",
};

const esTest = (ruta: string) => /(^|\/)__tests__\//.test(ruta) || /\.test\.[cm]?[jt]sx?$/.test(ruta);
const esCodigo = (ruta: string) => /\.[cm]?[jt]sx?$/.test(ruta);

/** Quita comentarios para que prosa como "no uses auth()" no dé falsos positivos. */
function sinComentarios(fuente: string): string {
  return fuente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
}

/** `auth()` llamado, o `auth` importado desde el módulo de auth (aunque se renombre con `as`). */
function usaAuthDirecto(fuente: string): boolean {
  const codigo = sinComentarios(fuente);
  if (/(^|[^.\w])auth\s*\(/.test(codigo)) return true;
  for (const m of codigo.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
    const [, nombres, modulo] = m;
    if (/(^|\/)auth$/.test(modulo) && /(^|[\s,])auth(\s+as\s+\w+)?\s*(,|$)/.test(nombres)) return true;
  }
  return false;
}

/** Lectura del rol/organización desde un objeto de sesión del JWT (`session.user.rol`, `session?.user?.rol`). */
function leeRolDelJwt(fuente: string): boolean {
  return /\bsession\??\.user\??\.(rol|organizacionId)\b/.test(sinComentarios(fuente));
}

function archivosDeProduccion(): string[] {
  return ZONAS.flatMap((z) => listarArchivos(join(RAIZ, z), (r) => esCodigo(aRutaRelativa(r)) && !esTest(aRutaRelativa(r)))).map(
    aRutaRelativa,
  );
}

describe("invariante: el panel decide acceso con la BD, no con el JWT", () => {
  it("el detector funciona (si esto falla, el escáner quedó obsoleto y los demás tests no protegen nada)", () => {
    expect(usaAuthDirecto('const s = await auth();')).toBe(true);
    expect(usaAuthDirecto('import { auth } from "@/lib/auth";')).toBe(true);
    expect(usaAuthDirecto('import { auth as a, signOut } from "../../lib/auth";')).toBe(true);
    expect(usaAuthDirecto('import { signOut } from "@/lib/auth";')).toBe(false);
    expect(usaAuthDirecto("// no uses auth() aquí\n/* auth() */ const x = 1;")).toBe(false);
    expect(usaAuthDirecto("const u = await sesionVigente();")).toBe(false);
    expect(leeRolDelJwt("if (session.user.rol === 'PUBLICO') x();")).toBe(true);
    expect(leeRolDelJwt("session?.user?.organizacionId")).toBe(true);
    expect(leeRolDelJwt("session?.user?.email")).toBe(false);
  });

  it("el escáner ve archivos de ambas zonas (no escanea el vacío)", () => {
    const archivos = archivosDeProduccion();
    expect(archivos).toEqual(
      expect.arrayContaining([
        "src/app/panel/layout.tsx",
        "src/app/panel/guards.ts",
        "src/app/panel/relay/[sesionId]/page.tsx",
        "src/app/api/panel/relay/[sesionId]/route.ts",
        "src/app/api/panel/revelar/route.ts",
      ]),
    );
  });

  it("ningún archivo de /panel o /api/panel llama auth() fuera de la lista permitida", () => {
    const infractores = archivosDeProduccion().filter((ruta) => !(ruta in AUTH_PERMITIDO) && usaAuthDirecto(leer(join(RAIZ, ruta))));
    expect(
      infractores,
      "Usa sesionVigente()/operadorVigente() de @/lib/usuario-vigente: el JWT no refleja degradaciones ni suspensiones.",
    ).toEqual([]);
  });

  it("la lista permitida no tiene entradas muertas (cada excepción sigue usando auth())", () => {
    for (const ruta of Object.keys(AUTH_PERMITIDO)) {
      expect(usaAuthDirecto(leer(join(RAIZ, ruta))), `${ruta} ya no llama auth(): quita la excepción`).toBe(true);
    }
  });

  it("nadie lee rol/organizacionId de la sesión del JWT (ni siquiera en los archivos permitidos)", () => {
    const infractores = archivosDeProduccion().filter((ruta) => leeRolDelJwt(leer(join(RAIZ, ruta))));
    expect(infractores).toEqual([]);
  });

  it("los guards compartidos autorizan por la BD", () => {
    for (const ruta of ["src/app/panel/guards.ts", "src/app/panel/layout.tsx"]) {
      expect(leer(join(RAIZ, ruta)), ruta).toMatch(/sesionVigente|operadorVigente/);
    }
  });
});
