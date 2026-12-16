// Invariante de ARQUITECTURA: toda superficie de ESCRITURA expuesta al visitante pasa por el modo demo.
//
// Por qué existe: el demo es público y su base no está cifrada ni tiene DPA. Un juez independiente
// encontró dos rutas (registro de organizaciones y mensajes del relay) que guardaban texto real de
// cualquier visitante porque nadie recordó añadir la guarda. "Hay que acordarse" no escala: aquí se
// obliga a CLASIFICAR cada ruta/acción de escritura y a demostrar su guarda leyendo el código.
//
// Cómo se mantiene: al crear una ruta POST/PUT/PATCH/DELETE o un archivo "use server" este test falla
// hasta que se añada a INVENTARIO con su clase. Una ruta PÚBLICA sin guarda de demo no se puede
// clasificar: o se protege, o se declara (con motivo) por qué no escribe datos del visitante.
import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "./repo";

// ── Descubrimiento (puro, probado abajo con fuentes sintéticas) ──────────────

const METODOS_ESCRITURA = ["POST", "PUT", "PATCH", "DELETE"] as const;
const ALT = METODOS_ESCRITURA.join("|");

/** Métodos de escritura que exporta un `route.ts`, en cualquiera de sus formas de exportar. */
export function metodosDeEscritura(codigo: string): string[] {
  // Sin comentarios: un `// export async function POST` no es un handler.
  const fuente = codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const encontrados = new Set<string>();
  const formas = [
    new RegExp(`export\\s+(?:async\\s+)?function\\s+(${ALT})\\b`, "g"), // export async function POST
    new RegExp(`export\\s+const\\s+(${ALT})\\b`, "g"), //                  export const POST = ...
    /export\s+const\s*\{([^}]*)\}/g, //                                  export const { GET, POST } = handlers
    /export\s*\{([^}]*)\}/g, //                                           export { POST }
  ];
  for (const forma of formas) {
    for (const m of fuente.matchAll(forma)) {
      for (const nombre of m[1].split(",").map((n) => n.trim().split(/\s+as\s+/).pop() ?? "")) {
        if ((METODOS_ESCRITURA as readonly string[]).includes(nombre)) encontrados.add(nombre);
      }
    }
  }
  return [...encontrados].sort();
}

/** Un archivo Server Action: directiva "use server" al inicio de una línea (arriba del archivo o en una función). */
export const esServerAction = (fuente: string): boolean => /^\s*["']use server["'];?\s*$/m.test(fuente);

/** Texto entre dos marcadores (para exigir que una guarda esté DENTRO de una función concreta). */
export function tramo(fuente: string, desde: RegExp, hasta: RegExp): string {
  const ini = fuente.search(desde);
  if (ini < 0) return "";
  const resto = fuente.slice(ini + 1);
  const fin = resto.search(hasta);
  return fuente.slice(ini, fin < 0 ? undefined : ini + 1 + fin);
}

// ── Inventario ───────────────────────────────────────────────────────────────

interface Evidencia {
  archivo: string;
  patron: RegExp;
  /** Si se da, el patrón debe aparecer DENTRO de este tramo del archivo y no en cualquier parte. */
  dentroDe?: { desde: RegExp; hasta: RegExp };
  porque: string;
}

type Entrada =
  | { clase: "PUBLICA_GUARDADA_EN_DEMO"; evidencias: Evidencia[] }
  /** Exige identidad vigente leída de la BD: el visitante anónimo no llega a escribir. */
  | { clase: "AUTENTICADA"; patron: RegExp; porque: string }
  /** Solo emite/cierra sesión o es una puerta exclusiva del demo; no persiste texto del visitante. */
  | { clase: "EXENTA"; patron?: RegExp; porque: string };

const SERVICIO_RELAY = "src/core/relay/servicio.ts";
const TRAMO_ORG = { desde: /async enviarMensajeOrg\(/, hasta: /async enviarMensajeVictima\(/ };
const TRAMO_VICTIMA = { desde: /async enviarMensajeVictima\(/, hasta: /async listarMensajesOrg\(/ };

const INVENTARIO: Record<string, Entrada> = {
  // ── Rutas HTTP ──
  "src/app/api/solicitudes/route.ts": {
    clase: "PUBLICA_GUARDADA_EN_DEMO",
    evidencias: [
      { archivo: "src/app/api/solicitudes/route.ts", patron: /registrarSolicitud\(/, porque: "toda escritura pasa por el servicio de intake" },
      { archivo: "src/core/intake/servicio.ts", patron: /problemasDeSolicitudDemo\(input\)/, porque: "el intake rechaza PII en demo antes de tocar la base" },
    ],
  },
  "src/app/api/organizaciones/route.ts": {
    clase: "PUBLICA_GUARDADA_EN_DEMO",
    evidencias: [
      { archivo: "src/app/api/organizaciones/route.ts", patron: /if \(esModoDemo\(\)\)[\s\S]*?status: 403/, porque: "en demo el registro se rechaza (pide correo y contraseña reales)" },
    ],
  },
  "src/app/api/seguimiento/[token]/route.ts": {
    clase: "PUBLICA_GUARDADA_EN_DEMO",
    evidencias: [
      { archivo: "src/app/api/seguimiento/[token]/route.ts", patron: /servicioRelay\.enviarMensajeVictima\(/, porque: "escribe solo vía el servicio de relay" },
      { archivo: SERVICIO_RELAY, patron: /textoAdmisible\(/, dentroDe: TRAMO_VICTIMA, porque: "el servicio aplica la guarda anti-PII al mensaje de la víctima" },
    ],
  },
  "src/app/api/panel/relay/[sesionId]/route.ts": {
    clase: "PUBLICA_GUARDADA_EN_DEMO",
    evidencias: [
      { archivo: "src/app/api/panel/relay/[sesionId]/route.ts", patron: /servicioRelay\.enviarMensajeOrg\(/, porque: "escribe solo vía el servicio de relay" },
      { archivo: SERVICIO_RELAY, patron: /textoAdmisible\(/, dentroDe: TRAMO_ORG, porque: "el servicio aplica la guarda anti-PII al mensaje de la org" },
    ],
  },
  "src/app/api/panel/revelar/route.ts": {
    clase: "AUTENTICADA",
    patron: /operadorVigente\(\)/,
    porque: "operador vigente; no recibe texto libre (solo UUIDs) y la revelación se audita",
  },
  "src/app/api/auth/[...nextauth]/route.ts": {
    clase: "EXENTA",
    patron: /handlers/,
    porque: "handlers de Auth.js: inicio/cierre de sesión; no persiste texto libre del visitante (login con rate-limit propio)",
  },

  // ── Server Actions ──
  "src/app/panel/acciones.ts": {
    clase: "AUTENTICADA",
    patron: /await sesionVigente\(\)/,
    porque: "toda acción del panel lee la sesión vigente de la BD",
  },
  "src/components/panel/acciones-demo.ts": {
    clase: "AUTENTICADA",
    patron: /usuario: sesionVigente/,
    porque: "el reinicio del demo exige sesión vigente y modo demo (y tiene rate-limit)",
  },
  "src/app/(auth)/ingresar/demo-acciones.ts": {
    clase: "EXENTA",
    patron: /if \(!esModoDemo\(\)\) return/,
    porque: "puerta exclusiva del demo, sin parámetros: solo inicia sesión con la cuenta de ejemplo",
  },
  "src/components/shell-v2/acciones.ts": {
    clase: "EXENTA",
    patron: /leerApariencia\(/,
    porque: "solo guarda la preferencia visual (tema/contraste) en una cookie con valor de lista cerrada; no persiste nada del visitante en la base",
  },
  "src/app/(auth)/ingresar/page.tsx": {
    clase: "EXENTA",
    patron: /signIn\(/,
    porque: "acción inline de login (credenciales): inicia sesión, no persiste datos del visitante",
  },
};

// ── Tests ────────────────────────────────────────────────────────────────────

const SRC = join(RAIZ, "src");

function superficiesDeEscritura(): string[] {
  const rutas = listarArchivos(join(SRC, "app", "api"), (r) => /[\\/]route\.ts$/.test(r))
    .filter((r) => metodosDeEscritura(leer(r)).length > 0)
    .map(aRutaRelativa);
  const acciones = listarArchivos(SRC, (r) => /\.(ts|tsx)$/.test(r) && !/__tests__|\.test\./.test(r))
    .filter((r) => esServerAction(leer(r)))
    .map(aRutaRelativa);
  return [...rutas, ...acciones].sort();
}

describe("detector de superficies de escritura (que no quede ciego)", () => {
  it.each([
    ["export async function POST(req: Request) {}", ["POST"]],
    ["export function DELETE() {}", ["DELETE"]],
    ["export const PATCH = handler;", ["PATCH"]],
    ["export const { GET, POST } = handlers;", ["POST"]],
    ["export { handler as PUT, handler as GET };", ["PUT"]],
    ["export async function GET() {}", []],
    ["// export async function POST() {}\nexport const dynamic = 'x';", []],
    ["/* export const DELETE = x; */", []],
  ])("%s → %j", (fuente, esperado) => {
    expect(metodosDeEscritura(fuente)).toEqual(esperado);
  });

  it("reconoce una Server Action por su directiva, también inline", () => {
    expect(esServerAction('"use server";\nexport async function a() {}')).toBe(true);
    expect(esServerAction('async function f() {\n    "use server";\n  }')).toBe(true);
    expect(esServerAction("// solo admite funciones async desde un archivo \"use server\": nada")).toBe(false);
  });

  it("encuentra al menos las superficies conocidas (si falla, el recorrido del repo quedó obsoleto)", () => {
    expect(superficiesDeEscritura()).toEqual(expect.arrayContaining(Object.keys(INVENTARIO)));
  });
});

describe("toda superficie de escritura está clasificada", () => {
  it("no hay rutas ni acciones de escritura sin clasificar (añade la nueva a INVENTARIO con su guarda)", () => {
    const sinClasificar = superficiesDeEscritura().filter((s) => !(s in INVENTARIO));
    expect(sinClasificar).toEqual([]);
  });

  it("el inventario no tiene entradas muertas (la ruta se borró o ya no escribe)", () => {
    const vivas = new Set(superficiesDeEscritura());
    expect(Object.keys(INVENTARIO).filter((s) => !vivas.has(s))).toEqual([]);
  });
});

describe("cada clase cumple lo que promete", () => {
  for (const [superficie, entrada] of Object.entries(INVENTARIO)) {
    it(`${superficie} (${entrada.clase})`, () => {
      const fuente = leer(join(RAIZ, superficie));
      if (entrada.clase === "PUBLICA_GUARDADA_EN_DEMO") {
        for (const ev of entrada.evidencias) {
          const base = leer(join(RAIZ, ev.archivo));
          const zona = ev.dentroDe ? tramo(base, ev.dentroDe.desde, ev.dentroDe.hasta) : base;
          expect(zona, `${ev.archivo}: falta la guarda de demo (${ev.porque})`).toMatch(ev.patron);
        }
      } else if (entrada.clase === "AUTENTICADA") {
        expect(fuente, `falta la comprobación de identidad (${entrada.porque})`).toMatch(entrada.patron);
      } else if (entrada.patron) {
        expect(fuente, `ya no cumple su excepción (${entrada.porque})`).toMatch(entrada.patron);
      }
    });
  }
});
