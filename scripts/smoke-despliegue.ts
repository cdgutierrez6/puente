/**
 * Smoke test de despliegue (T4.6): verifica, contra CUALQUIER instancia de Puente ya levantada
 * (Vercel, docker compose, sandbox), que lo mínimo que prometemos es cierto:
 *
 *   1. SALUD   /api/salud responde 200 con la BD "ok" y SOLO los campos documentados.
 *   2. MODO    el modo declarado es válido y, si se pide, es el esperado.
 *   3. PII     en modo demo, las superficies públicas no contienen correos ni teléfonos reales
 *              y las rutas privadas no se sirven sin sesión.
 *   4. CSP     la página de inicio trae una CSP con nonce por petición, sin 'unsafe-eval' ni
 *              'unsafe-inline' en scripts, y las cabeceras de seguridad estáticas.
 *
 * Uso (la instancia ya debe estar arriba):
 *   npx tsx scripts/smoke-despliegue.ts --url http://127.0.0.1:3000 --modo-esperado demo
 *   SMOKE_URL=https://puente.ejemplo.org npx tsx scripts/smoke-despliegue.ts
 *
 * Códigos de salida: 0 todo bien · 1 algún chequeo falló · 2 uso incorrecto.
 *
 * LÍMITES HONESTOS (no prometer de más):
 *  - El chequeo de PII es una HEURÍSTICA sobre superficies públicas y anónimas: detecta fugas
 *    obvias (un correo o celular colombiano en claro), NO demuestra ausencia de PII. La garantía
 *    real son los tests de la capa de datos y el cifrado de campo.
 *  - Con modo != demo el despliegue SÍ puede tener datos reales; el chequeo de PII se omite y el
 *    informe lo dice, en vez de dar un falso verde.
 *
 * Diseño: las funciones `evaluar*` son PURAS (reciben datos, devuelven veredictos) y están
 * testeadas sin red; `ejecutarSmoke` es la única que hace I/O y recibe `fetch` inyectable.
 */
import { pathToFileURL } from "node:url";

// Espejo de MODOS en src/lib/env.ts. No se importa de allí: ese módulo valida el entorno al
// cargarse y este script debe correr sin ninguna variable. El test de paridad lo vigila.
export const MODOS_VALIDOS = ["demo", "piloto", "produccion"] as const;
export type ModoDespliegue = (typeof MODOS_VALIDOS)[number];

/** Campos que /api/salud puede exponer. Cualquier otro es una fuga a revisar. */
export const CAMPOS_SALUD_PERMITIDOS = ["db", "modo", "version"] as const;

/** Superficies públicas y anónimas que se rastrean en busca de PII. */
export const RUTAS_PUBLICAS_POR_DEFECTO = ["/", "/mapa", "/solicitar", "/ayudar", "/api/mapa", "/api/municipios"] as const;

/** Rutas que NO deben servirse a un visitante anónimo (esperado: redirección o 401/403). */
export const RUTAS_PRIVADAS = ["/panel"] as const;

export interface Veredicto {
  nombre: string;
  ok: boolean;
  detalle: string;
}

const ok = (nombre: string, detalle: string): Veredicto => ({ nombre, ok: true, detalle });
const falla = (nombre: string, detalle: string): Veredicto => ({ nombre, ok: false, detalle });

// ───────────────────────── 1 y 2: salud y modo ─────────────────────────

export function evaluarSalud(status: number, cuerpo: unknown): Veredicto[] {
  if (status !== 200) return [falla("salud", `/api/salud respondió ${status} (se esperaba 200)`)];
  if (typeof cuerpo !== "object" || cuerpo === null || Array.isArray(cuerpo)) {
    return [falla("salud", "el cuerpo de /api/salud no es un objeto JSON")];
  }
  const datos = cuerpo as Record<string, unknown>;
  const resultados: Veredicto[] = [];

  resultados.push(
    datos.db === "ok" ? ok("salud", "db = ok") : falla("salud", `db = ${JSON.stringify(datos.db)} (se esperaba "ok")`),
  );

  const extra = Object.keys(datos).filter((k) => !(CAMPOS_SALUD_PERMITIDOS as readonly string[]).includes(k));
  resultados.push(
    extra.length === 0
      ? ok("salud-sin-fugas", "solo expone db, modo y version")
      : falla("salud-sin-fugas", `campos no documentados en /api/salud: ${extra.join(", ")}`),
  );
  return resultados;
}

export function evaluarModo(cuerpo: unknown, esperado?: string): Veredicto {
  const modo = typeof cuerpo === "object" && cuerpo !== null ? (cuerpo as Record<string, unknown>).modo : undefined;
  if (typeof modo !== "string" || !(MODOS_VALIDOS as readonly string[]).includes(modo)) {
    return falla("modo", `modo inválido o ausente: ${JSON.stringify(modo)} (válidos: ${MODOS_VALIDOS.join(", ")})`);
  }
  if (esperado !== undefined && modo !== esperado) {
    return falla("modo", `modo = ${modo}, se esperaba ${esperado}`);
  }
  return ok("modo", `modo = ${modo}${esperado ? " (coincide con el esperado)" : ""}`);
}

// ───────────────────────── 3: PII ─────────────────────────

/**
 * Direcciones ilustrativas que la propia interfaz muestra como ejemplo (texto de ayuda de los
 * formularios). No son datos de nadie. Se amplía por CLI con --permitir-correo.
 */
export const CORREOS_DE_EJEMPLO = ["nombre@organizacion.org"] as const;

/** Dominios reservados por RFC 2606 / 6761: nunca pertenecen a una persona real. */
const SUFIJOS_RESERVADOS = [".invalid", ".test", ".example", ".localhost"];
const DOMINIOS_RESERVADOS = ["example.com", "example.org", "example.net", "localhost"];

const REGEX_CORREO = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
// Celular colombiano: 3XX XXX XXXX, con o sin +57, separado por espacios o guiones. Los lookarounds
// evitan casar dentro de números más largos (timestamps, hashes) o de identificadores.
const REGEX_CELULAR = /(?<![\w.-])(?:\+?57[\s-]?)?3\d{2}[\s-]?\d{3}[\s-]?\d{4}(?![\w-])/g;

function esCorreoReservado(correo: string): boolean {
  const dominio = correo.slice(correo.lastIndexOf("@") + 1).toLowerCase();
  return DOMINIOS_RESERVADOS.includes(dominio) || SUFIJOS_RESERVADOS.some((s) => dominio.endsWith(s));
}

/** Devuelve los textos que parecen PII real. No incluye los valores en el informe (ver abajo). */
export function buscarPii(texto: string, permitidos: readonly string[] = []): { correos: string[]; celulares: string[] } {
  const conocidos = new Set([...CORREOS_DE_EJEMPLO, ...permitidos].map((c) => c.toLowerCase()));
  const correos = (texto.match(REGEX_CORREO) ?? []).filter((c) => !conocidos.has(c.toLowerCase()) && !esCorreoReservado(c));
  const celulares = texto.match(REGEX_CELULAR) ?? [];
  return { correos: [...new Set(correos)], celulares: [...new Set(celulares)] };
}

/** Enmascara para el informe: un smoke que imprime la PII que encuentra la reparte por los logs de CI. */
function enmascarar(valor: string): string {
  return valor.length <= 4 ? "****" : `${valor.slice(0, 2)}…${valor.slice(-2)}`;
}

export function evaluarPii(ruta: string, texto: string, permitidos: readonly string[] = []): Veredicto {
  const { correos, celulares } = buscarPii(texto, permitidos);
  if (correos.length === 0 && celulares.length === 0) return ok(`pii ${ruta}`, "sin correos ni celulares en claro");
  const partes = [
    ...correos.map((c) => `correo ${enmascarar(c)}`),
    ...celulares.map((c) => `celular ${enmascarar(c)}`),
  ];
  return falla(`pii ${ruta}`, `posible PII en una superficie pública: ${partes.join(", ")}`);
}

/** Una ruta privada no debe devolver contenido (200) a un visitante sin sesión. */
export function evaluarRutaPrivada(ruta: string, status: number): Veredicto {
  const protegida = (status >= 300 && status < 400) || status === 401 || status === 403;
  return protegida
    ? ok(`privada ${ruta}`, `anónimo recibe ${status}`)
    : falla(`privada ${ruta}`, `anónimo recibe ${status}; se esperaba redirección a ingreso o 401/403`);
}

// ───────────────────────── 4: CSP y cabeceras ─────────────────────────

/** Cabeceras estáticas que next.config.ts debe enviar siempre (valor = lo mínimo que debe contener). */
export const CABECERAS_ESTATICAS_REQUERIDAS: Readonly<Record<string, string>> = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=",
  "cross-origin-opener-policy": "same-origin",
};

/** Directivas que no pueden faltar en la CSP completa (la de src/lib/csp.ts). */
const DIRECTIVAS_OBLIGATORIAS: Readonly<Record<string, string>> = {
  "default-src": "'self'",
  "object-src": "'none'",
  "base-uri": "'none'",
  "frame-ancestors": "'none'",
};

function directivasDe(csp: string): Map<string, string[]> {
  const mapa = new Map<string, string[]>();
  for (const trozo of csp.split(";")) {
    const [nombre, ...valores] = trozo.trim().split(/\s+/);
    if (nombre) mapa.set(nombre.toLowerCase(), valores);
  }
  return mapa;
}

export interface CspObservada {
  /** Valor de la CSP completa (la que lleva script-src), y si llegó en modo bloqueo o solo reporte. */
  valor: string;
  enforce: boolean;
}

/**
 * Extrae la CSP completa de las cabeceras. Convive con la CSP mínima estática
 * (`frame-ancestors 'none'`, siempre enforce): se elige la que trae `script-src`.
 * `Headers.get` une los valores repetidos con ", "; la CSP usa ";" entre directivas, así que
 * separar por coma es seguro.
 */
export function extraerCsp(cabeceras: Headers): CspObservada | null {
  const candidatas: CspObservada[] = [];
  for (const [nombre, enforce] of [
    ["content-security-policy", true],
    ["content-security-policy-report-only", false],
  ] as const) {
    for (const valor of (cabeceras.get(nombre) ?? "").split(",")) {
      if (valor.trim()) candidatas.push({ valor: valor.trim(), enforce });
    }
  }
  return candidatas.find((c) => directivasDe(c.valor).has("script-src")) ?? null;
}

export function evaluarCsp(csp: CspObservada | null, opciones: { exigirEnforce?: boolean } = {}): Veredicto[] {
  if (!csp) return [falla("csp", "no hay CSP con script-src (ni enforce ni report-only)")];
  const directivas = directivasDe(csp.valor);
  const resultados: Veredicto[] = [];

  const faltan = Object.entries(DIRECTIVAS_OBLIGATORIAS).filter(([nombre, valor]) => !directivas.get(nombre)?.includes(valor));
  resultados.push(
    faltan.length === 0
      ? ok("csp-directivas", "default-src, object-src, base-uri y frame-ancestors restringidos")
      : falla("csp-directivas", `faltan o son laxas: ${faltan.map(([n, v]) => `${n} ${v}`).join(", ")}`),
  );

  const scripts = directivas.get("script-src") ?? [];
  const tieneNonce = scripts.some((v) => /^'nonce-[A-Za-z0-9+/=_-]{16,}'$/.test(v));
  const inseguro = scripts.filter((v) => v === "'unsafe-eval'" || v === "'unsafe-inline'");
  resultados.push(
    tieneNonce && inseguro.length === 0
      ? ok("csp-scripts", "script-src con nonce y sin unsafe-eval / unsafe-inline")
      : falla("csp-scripts", `script-src sin nonce válido o con ${inseguro.join(", ") || "valores inseguros"}`),
  );

  if (opciones.exigirEnforce) {
    resultados.push(
      csp.enforce
        ? ok("csp-enforce", "la CSP completa se aplica (enforce)")
        : falla("csp-enforce", "la CSP completa está en report-only (src/lib/csp.ts: CSP_MODO)"),
    );
  } else {
    // Honestidad: report-only no bloquea nada. Se informa sin fallar, salvo que se exija.
    resultados.push(ok("csp-modo", csp.enforce ? "enforce" : "report-only (no bloquea; informativo)"));
  }
  return resultados;
}

/** El nonce debe ser nuevo en cada petición: uno repetido anula la protección. */
export function evaluarNonceUnico(a: CspObservada | null, b: CspObservada | null): Veredicto {
  const nonce = (c: CspObservada | null) => c?.valor.match(/'nonce-([^']+)'/)?.[1];
  const [na, nb] = [nonce(a), nonce(b)];
  if (!na || !nb) return falla("csp-nonce-unico", "no se pudo leer el nonce de una de las dos peticiones");
  return na === nb ? falla("csp-nonce-unico", "el nonce se repite entre peticiones") : ok("csp-nonce-unico", "nonce distinto por petición");
}

export function evaluarCabecerasEstaticas(cabeceras: Headers): Veredicto {
  const faltan = Object.entries(CABECERAS_ESTATICAS_REQUERIDAS)
    .filter(([nombre, fragmento]) => !(cabeceras.get(nombre) ?? "").includes(fragmento))
    .map(([nombre]) => nombre);
  const expone = cabeceras.has("x-powered-by");
  if (faltan.length === 0 && !expone) return ok("cabeceras", "cabeceras de seguridad estáticas presentes y sin x-powered-by");
  return falla("cabeceras", [faltan.length ? `faltan: ${faltan.join(", ")}` : "", expone ? "expone x-powered-by" : ""].filter(Boolean).join("; "));
}

// ───────────────────────── orquestación (I/O) ─────────────────────────

export interface OpcionesSmoke {
  baseUrl: string;
  modoEsperado?: string;
  exigirCspEnforce?: boolean;
  rutasPublicas?: readonly string[];
  correosPermitidos?: readonly string[];
  /** Segundos que se espera a que /api/salud deje de fallar (arranque del contenedor). */
  esperaSegundos?: number;
  fetchFn?: typeof fetch;
  dormir?: (ms: number) => Promise<void>;
}

const PAUSA_ENTRE_INTENTOS_MS = 2_000;
const TIMEOUT_PETICION_MS = 10_000;

/** Reintenta la sonda de salud hasta que responda 200 o se agote la espera: un contenedor tarda en arrancar. */
async function esperarSalud(url: string, o: Required<Pick<OpcionesSmoke, "fetchFn" | "dormir">> & { esperaSegundos: number }) {
  const limite = Date.now() + o.esperaSegundos * 1_000;
  for (;;) {
    try {
      const res = await o.fetchFn(url, { signal: AbortSignal.timeout(TIMEOUT_PETICION_MS), cache: "no-store" });
      if (res.ok || Date.now() >= limite) return res;
    } catch (err) {
      if (Date.now() >= limite) throw err;
    }
    await o.dormir(PAUSA_ENTRE_INTENTOS_MS);
  }
}

export async function ejecutarSmoke(opciones: OpcionesSmoke): Promise<Veredicto[]> {
  const fetchFn = opciones.fetchFn ?? fetch;
  const dormir = opciones.dormir ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const base = opciones.baseUrl.replace(/\/+$/, "");
  const peticion = (ruta: string, init: RequestInit = {}) =>
    fetchFn(`${base}${ruta}`, { signal: AbortSignal.timeout(TIMEOUT_PETICION_MS), cache: "no-store", ...init });
  const veredictos: Veredicto[] = [];

  // 1 y 2 — salud y modo
  let cuerpoSalud: unknown;
  try {
    const res = await esperarSalud(`${base}/api/salud`, { fetchFn, dormir, esperaSegundos: opciones.esperaSegundos ?? 0 });
    cuerpoSalud = await res.json().catch(() => undefined);
    veredictos.push(...evaluarSalud(res.status, cuerpoSalud));
  } catch (err) {
    veredictos.push(falla("salud", `no se pudo conectar con ${base}/api/salud: ${err instanceof Error ? err.message : "error"}`));
    return veredictos; // sin servicio no tiene sentido seguir
  }
  veredictos.push(evaluarModo(cuerpoSalud, opciones.modoEsperado));

  // 3 — PII y rutas privadas. Solo en demo: en piloto/producción hay datos reales por diseño.
  const modo = (cuerpoSalud as { modo?: string } | undefined)?.modo;
  if (modo === "demo") {
    for (const ruta of opciones.rutasPublicas ?? RUTAS_PUBLICAS_POR_DEFECTO) {
      try {
        const res = await peticion(ruta);
        veredictos.push(res.ok ? evaluarPii(ruta, await res.text(), opciones.correosPermitidos) : falla(`pii ${ruta}`, `la ruta respondió ${res.status}`));
      } catch (err) {
        veredictos.push(falla(`pii ${ruta}`, err instanceof Error ? err.message : "error de red"));
      }
    }
    for (const ruta of RUTAS_PRIVADAS) {
      try {
        // redirect "manual": queremos ver el 307 hacia /ingresar, no el HTML de la página de login.
        const res = await peticion(ruta, { redirect: "manual" });
        veredictos.push(evaluarRutaPrivada(ruta, res.status));
      } catch (err) {
        veredictos.push(falla(`privada ${ruta}`, err instanceof Error ? err.message : "error de red"));
      }
    }
  } else {
    veredictos.push(ok("pii", `omitido: el modo ${modo ?? "desconocido"} puede contener datos reales; no es un chequeo de demo`));
  }

  // 4 — CSP y cabeceras (dos peticiones: el nonce debe cambiar)
  try {
    const [a, b] = [await peticion("/"), await peticion("/")];
    const cspA = extraerCsp(a.headers);
    veredictos.push(...evaluarCsp(cspA, { exigirEnforce: opciones.exigirCspEnforce }));
    veredictos.push(evaluarNonceUnico(cspA, extraerCsp(b.headers)));
    veredictos.push(evaluarCabecerasEstaticas(a.headers));
  } catch (err) {
    veredictos.push(falla("csp", err instanceof Error ? err.message : "error de red"));
  }
  return veredictos;
}

// ───────────────────────── CLI ─────────────────────────

export interface ArgumentosCli {
  url?: string;
  modoEsperado?: string;
  exigirCspEnforce: boolean;
  esperaSegundos: number;
  correosPermitidos: string[];
}

export function leerArgumentos(argv: readonly string[], env: Record<string, string | undefined>): ArgumentosCli {
  const args: ArgumentosCli = { url: env.SMOKE_URL, exigirCspEnforce: false, esperaSegundos: 0, correosPermitidos: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const siguiente = () => {
      const v = argv[++i];
      if (v === undefined) throw new Error(`falta el valor de ${a}`);
      return v;
    };
    if (a === "--url") args.url = siguiente();
    else if (a === "--modo-esperado") args.modoEsperado = siguiente();
    else if (a === "--espera") args.esperaSegundos = Number(siguiente());
    else if (a === "--permitir-correo") args.correosPermitidos.push(siguiente());
    else if (a === "--exigir-csp-enforce") args.exigirCspEnforce = true;
    else throw new Error(`argumento desconocido: ${a}`);
  }
  if (!Number.isFinite(args.esperaSegundos) || args.esperaSegundos < 0) throw new Error("--espera debe ser un número >= 0");
  if (args.modoEsperado && !(MODOS_VALIDOS as readonly string[]).includes(args.modoEsperado)) {
    throw new Error(`--modo-esperado debe ser uno de: ${MODOS_VALIDOS.join(", ")}`);
  }
  return args;
}

async function main(): Promise<number> {
  let args: ArgumentosCli;
  try {
    args = leerArgumentos(process.argv.slice(2), process.env);
    if (!args.url) throw new Error("indica la instancia con --url o SMOKE_URL");
    new URL(args.url);
  } catch (err) {
    console.error(`Uso incorrecto: ${err instanceof Error ? err.message : err}`);
    console.error("npx tsx scripts/smoke-despliegue.ts --url http://127.0.0.1:3000 [--modo-esperado demo] [--espera 60] [--exigir-csp-enforce] [--permitir-correo a@b.org]");
    return 2;
  }
  const veredictos = await ejecutarSmoke({ ...args, baseUrl: args.url! });
  for (const v of veredictos) console.log(`${v.ok ? "OK    " : "FALLO "} ${v.nombre}: ${v.detalle}`);
  const fallos = veredictos.filter((v) => !v.ok).length;
  console.log(fallos === 0 ? `\nSmoke OK (${veredictos.length} chequeos).` : `\nSmoke FALLÓ: ${fallos} de ${veredictos.length} chequeos.`);
  return fallos === 0 ? 0 : 1;
}

// Solo se ejecuta como CLI; al importarlo desde un test no hace nada.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((codigo) => process.exit(codigo));
}
