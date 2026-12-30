import { createHash } from "node:crypto";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { GET } from "@/app/sw.js/route";
import { REGISTROS_EMERGENCIA, resolverNumerosEmergencia } from "@/content/emergencia";
import { RESPALDO_GLOBAL as RESPALDO } from "@/content/emergencia/tipos";
import { datosDeEmergencia, htmlSinConexion, scriptSinConexion, TEXTOS_SIN_CONEXION } from "../pantalla-sin-conexion";
import { construirServiceWorker } from "../service-worker";
import { NADIE_RESPONDE, ROTULO_PROYECTO } from "@/content/aviso-proyecto";

type Manejador = (e: unknown) => void;

/** Ejecuta el service worker con un `self` falso y una red que el test controla. */
function arrancar(red: () => Promise<unknown>) {
  const manejadores: Record<string, Manejador> = {};
  const caches = { open: vi.fn(), match: vi.fn(), keys: vi.fn() };
  const fetch = vi.fn(red);
  const self = {
    addEventListener: (tipo: string, m: Manejador) => (manejadores[tipo] = m),
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
    registration: {},
  };
  vm.runInNewContext(construirServiceWorker().codigo, { self, fetch, Response, caches });
  async function navegar(mode = "navigate", method = "GET"): Promise<Response | undefined> {
    let respuesta: Promise<Response> | undefined;
    manejadores.fetch({
      request: { mode, method, url: "https://puente.test/panel" },
      preloadResponse: Promise.resolve(undefined),
      respondWith: (p: Promise<Response>) => (respuesta = p),
    });
    return respuesta;
  }
  return { self, fetch, caches, navegar };
}

describe("service worker", () => {
  it("con red devuelve la respuesta del servidor tal cual, también un error HTTP", async () => {
    const del500 = { status: 500 };
    const sw = arrancar(async () => del500);
    expect(await sw.navegar()).toBe(del500);
  });

  it("sin red muestra la pantalla de emergencia con su propia CSP", async () => {
    const sw = arrancar(() => Promise.reject(new TypeError("sin red")));
    const r = (await sw.navegar())!;
    expect(r.status).toBe(200);
    expect(await r.text()).toContain(TEXTOS_SIN_CONEXION.titulo);
    expect(r.headers.get("content-security-policy")).toContain("default-src 'none'");
  });

  it("no toca nada que no sea una navegación GET (API, POST, recursos)", async () => {
    const sw = arrancar(async () => ({}));
    expect(await sw.navegar("cors")).toBeUndefined();
    expect(await sw.navegar("same-origin")).toBeUndefined();
    expect(await sw.navegar("navigate", "POST")).toBeUndefined();
    expect(sw.fetch).not.toHaveBeenCalled();
  });

  it("no guarda nada: ni Cache Storage ni IndexedDB", async () => {
    const { codigo } = construirServiceWorker();
    const sinPantalla = codigo.replace(/^const PANTALLA=.*$/m, "");
    expect(sinPantalla).not.toMatch(/caches|indexedDB|localStorage|\.put\(|addAll/);
    const sw = arrancar(() => Promise.reject(new Error()));
    await sw.navegar();
    for (const f of Object.values(sw.caches)) expect(f).not.toHaveBeenCalled();
  });

  it("la CSP autoriza exactamente el script y el estilo del documento", async () => {
    const r = (await arrancar(() => Promise.reject(new Error())).navegar())!;
    const csp = r.headers.get("content-security-policy")!;
    const html = await r.text();
    for (const etiqueta of ["script", "style"]) {
      const contenido = html.match(new RegExp(`<${etiqueta}>([\\s\\S]*?)</${etiqueta}>`))![1];
      expect(csp).toContain(`${etiqueta}-src 'sha256-${createHash("sha256").update(contenido).digest("base64")}'`);
    }
  });

  it("la versión sale del contenido y /sw.js no se cachea", async () => {
    const res = GET();
    expect(res.headers.get("cache-control")).toContain("no-cache");
    expect(res.headers.get("content-type")).toContain("javascript");
    expect(await res.text()).toContain(construirServiceWorker(true).version); // el entorno de test es sin datos reales
  });
});

describe("pantalla sin conexión: números", () => {
  const permitidos = new Set<string>([...RESPALDO, ...REGISTROS_EMERGENCIA.flatMap((r) => r.servicios.map((s) => s.numero))]);

  it("todo número ofrecido sale del registro de emergencias", () => {
    for (const d of Object.values(datosDeEmergencia())) for (const n of d.numeros) expect(permitidos.has(n.numero)).toBe(true);
    for (const [, n] of htmlSinConexion("").matchAll(/href="tel:([^"]*)"/g)) expect(permitidos.has(n)).toBe(true);
  });

  it("el primer número de cada país es el mismo que el de la app", () => {
    for (const [codigo, d] of Object.entries(datosDeEmergencia())) {
      const n = resolverNumerosEmergencia(codigo);
      expect(d.numeros[0].numero, codigo).toBe(n.estado === "sin-certeza" ? n.respaldoGlobal[0] : n.registro.numeroPrincipal);
    }
  });

  it("sin JavaScript ni país elegido: primero Colombia NOMBRADA y luego el respaldo", () => {
    const botones = [...htmlSinConexion("").matchAll(/href="tel:(\d+)">([^<]*)</g)];
    expect(botones.map((m) => m[1])).toEqual(["123", ...RESPALDO]);
    expect(botones[0][2]).toBe("Si estás en Colombia: llamar al 123");
  });

  it("el script es JavaScript válido y no promete nada", () => {
    expect(() => new vm.Script(scriptSinConexion())).not.toThrow();
    expect(JSON.stringify(TEXTOS_SIN_CONEXION)).not.toMatch(/en camino|rescat|llegaremos|minutos|\benviado\b/i);
  });
});

describe("sin datos reales, la pantalla sin conexión lo dice", () => {
  it("lleva el mismo aviso que el sitio, y solo en esa instalación", () => {
    expect(htmlSinConexion("", true)).toContain(`${ROTULO_PROYECTO}. ${NADIE_RESPONDE}`);
    expect(htmlSinConexion("")).not.toContain(NADIE_RESPONDE);
    expect(construirServiceWorker(true).version).not.toBe(construirServiceWorker().version);
  });
});
