import { describe, it, expect } from "vitest";
import { MODOS } from "@/lib/env";
import { construirCsp, generarNonce } from "@/lib/csp";
import { securityHeaders } from "../../../../../next.config";
import {
  CAMPOS_SALUD_PERMITIDOS,
  MODOS_VALIDOS,
  buscarPii,
  ejecutarSmoke,
  evaluarCabecerasEstaticas,
  evaluarCsp,
  evaluarModo,
  evaluarNonceUnico,
  evaluarPii,
  evaluarRutaPrivada,
  evaluarSalud,
  extraerCsp,
  leerArgumentos,
} from "../../../../../scripts/smoke-despliegue";

const cabecerasReales = () => {
  const h = new Headers();
  for (const { key, value } of securityHeaders) h.append(key, value);
  return h;
};

/** Cabeceras como las emite la app: estáticas de next.config + CSP completa del proxy. */
const cabecerasApp = (nombreCsp = "Content-Security-Policy-Report-Only") => {
  const h = cabecerasReales();
  h.set(nombreCsp, construirCsp({ nonce: generarNonce() }));
  return h;
};

describe("invariantes que atan el smoke a la app real", () => {
  it("MODOS_VALIDOS es idéntico a MODOS de env.ts (una sola fuente de verdad, vigilada)", () => {
    expect([...MODOS_VALIDOS]).toEqual([...MODOS]);
  });

  it("la CSP real que construye el proxy pasa el chequeo de CSP", () => {
    const csp = extraerCsp(cabecerasApp());
    expect(evaluarCsp(csp).every((v) => v.ok)).toBe(true);
  });

  it("las cabeceras estáticas reales de next.config pasan el chequeo", () => {
    expect(evaluarCabecerasEstaticas(cabecerasReales()).ok).toBe(true);
  });
});

describe("salud y modo", () => {
  it("acepta la respuesta documentada", () => {
    const v = evaluarSalud(200, { db: "ok", modo: "demo", version: "abc" });
    expect(v.every((x) => x.ok)).toBe(true);
  });

  it("falla si la BD no está ok, si no es 200 o si el cuerpo no es un objeto", () => {
    expect(evaluarSalud(503, { db: "error" })[0].ok).toBe(false);
    expect(evaluarSalud(200, { db: "error" }).some((x) => !x.ok)).toBe(true);
    expect(evaluarSalud(200, "ok")[0].ok).toBe(false);
    expect(evaluarSalud(200, [])[0].ok).toBe(false);
  });

  it("detecta un campo nuevo no documentado (posible fuga)", () => {
    const v = evaluarSalud(200, { db: "ok", modo: "demo", version: "x", dbUrl: "postgres://…" });
    const fuga = v.find((x) => x.nombre === "salud-sin-fugas");
    expect(fuga?.ok).toBe(false);
    expect(fuga?.detalle).toContain("dbUrl");
    expect(CAMPOS_SALUD_PERMITIDOS).toEqual(["db", "modo", "version"]);
  });

  it("modo: válido, inválido y distinto del esperado", () => {
    expect(evaluarModo({ modo: "demo" }).ok).toBe(true);
    expect(evaluarModo({ modo: "demo" }, "demo").ok).toBe(true);
    expect(evaluarModo({ modo: "demo" }, "produccion").ok).toBe(false);
    expect(evaluarModo({ modo: "otro" }).ok).toBe(false);
    expect(evaluarModo(undefined).ok).toBe(false);
  });
});

describe("PII", () => {
  it("detecta correos y celulares colombianos en claro", () => {
    const r = buscarPii("escribe a maria.perez@gmail.com o al +57 300 123 4567 y al 3101234567");
    expect(r.correos).toEqual(["maria.perez@gmail.com"]);
    expect(r.celulares).toHaveLength(2);
  });

  it("no marca dominios reservados, ejemplos de la UI ni correos permitidos", () => {
    const texto = "a@example.com b@x.invalid c@y.test nombre@organizacion.org soporte@puente.org";
    expect(buscarPii(texto, ["soporte@puente.org"]).correos).toEqual([]);
    expect(buscarPii(texto).correos).toEqual(["soporte@puente.org"]);
  });

  it("no casa números largos, timestamps ni identificadores", () => {
    expect(buscarPii("t=1734300000000 id=abc3001234567 hash 13001234567890").celulares).toEqual([]);
  });

  it("el informe enmascara el dato: no reparte PII por los logs de CI", () => {
    const v = evaluarPii("/", "contacto: maria.perez@gmail.com 3001234567");
    expect(v.ok).toBe(false);
    expect(v.detalle).not.toContain("maria.perez");
    expect(v.detalle).not.toContain("3001234567");
  });

  it("rutas privadas: redirección y 401/403 pasan; 200 falla", () => {
    for (const s of [307, 401, 403]) expect(evaluarRutaPrivada("/panel", s).ok).toBe(true);
    expect(evaluarRutaPrivada("/panel", 200).ok).toBe(false);
    expect(evaluarRutaPrivada("/panel", 500).ok).toBe(false);
  });
});

describe("CSP", () => {
  it("sin CSP completa falla (la estática con solo frame-ancestors no basta)", () => {
    const solo = new Headers({ "Content-Security-Policy": "frame-ancestors 'none'" });
    expect(extraerCsp(solo)).toBeNull();
    expect(evaluarCsp(null)[0].ok).toBe(false);
  });

  it("elige la CSP con script-src aunque convivan dos cabeceras", () => {
    const csp = extraerCsp(cabecerasApp());
    expect(csp?.enforce).toBe(false);
    expect(extraerCsp(cabecerasApp("Content-Security-Policy"))?.enforce).toBe(true);
  });

  it("falla con unsafe-eval o unsafe-inline en scripts, o sin nonce", () => {
    const base = construirCsp({ nonce: generarNonce() });
    const conEval = { valor: base.replace("'strict-dynamic'", "'strict-dynamic' 'unsafe-eval'"), enforce: true };
    const sinNonce = { valor: base.replace(/'nonce-[^']+'/, "'unsafe-inline'"), enforce: true };
    expect(evaluarCsp(conEval).some((v) => !v.ok)).toBe(true);
    expect(evaluarCsp(sinNonce).some((v) => !v.ok)).toBe(true);
  });

  it("falla si falta una directiva obligatoria", () => {
    const sinObjeto = { valor: construirCsp({ nonce: generarNonce() }).replace("object-src 'none'; ", ""), enforce: true };
    expect(evaluarCsp(sinObjeto).some((v) => !v.ok)).toBe(true);
  });

  it("report-only informa pero solo falla si se exige enforce", () => {
    const csp = extraerCsp(cabecerasApp());
    expect(evaluarCsp(csp).every((v) => v.ok)).toBe(true);
    expect(evaluarCsp(csp, { exigirEnforce: true }).some((v) => !v.ok)).toBe(true);
  });

  it("el nonce debe cambiar entre peticiones", () => {
    const a = extraerCsp(cabecerasApp());
    const b = extraerCsp(cabecerasApp());
    expect(evaluarNonceUnico(a, b).ok).toBe(true);
    expect(evaluarNonceUnico(a, a).ok).toBe(false);
    expect(evaluarNonceUnico(a, null).ok).toBe(false);
  });

  it("cabeceras estáticas: falta una o aparece x-powered-by", () => {
    const sin = cabecerasReales();
    sin.delete("x-frame-options");
    expect(evaluarCabecerasEstaticas(sin).ok).toBe(false);
    const expone = cabecerasReales();
    expone.set("x-powered-by", "Next.js");
    expect(evaluarCabecerasEstaticas(expone).ok).toBe(false);
  });
});

describe("ejecutarSmoke (con fetch simulado)", () => {
  const PAGINA_LIMPIA = "<html>Puente: ayuda coordinada. Ejemplo: nombre@organizacion.org</html>";

  function crearFetch(opciones: { modo?: string; pagina?: string; panel?: number; csp?: boolean } = {}) {
    const { modo = "demo", pagina = PAGINA_LIMPIA, panel = 307, csp = true } = opciones;
    const llamadas: string[] = [];
    const fetchFn = (async (entrada: string | URL | Request) => {
      const url = String(entrada);
      const ruta = new URL(url).pathname;
      llamadas.push(ruta);
      if (ruta === "/api/salud") return Response.json({ db: "ok", modo, version: "local" });
      if (ruta === "/panel") return new Response(null, { status: panel });
      const h = csp ? cabecerasApp() : cabecerasReales();
      return new Response(pagina, { headers: h });
    }) as typeof fetch;
    return { fetchFn, llamadas };
  }

  it("instancia sana en demo: todo OK", async () => {
    const { fetchFn } = crearFetch();
    const v = await ejecutarSmoke({ baseUrl: "http://x/", modoEsperado: "demo", fetchFn });
    expect(v.filter((x) => !x.ok)).toEqual([]);
  });

  it("falla si una superficie pública filtra un correo real", async () => {
    const { fetchFn } = crearFetch({ pagina: "<p>maria@gmail.com</p>" });
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn });
    expect(v.some((x) => !x.ok && x.nombre.startsWith("pii"))).toBe(true);
  });

  it("falla si /panel se sirve a un anónimo", async () => {
    const { fetchFn } = crearFetch({ panel: 200 });
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn });
    expect(v.some((x) => !x.ok && x.nombre === "privada /panel")).toBe(true);
  });

  it("falla si no hay CSP completa", async () => {
    const { fetchFn } = crearFetch({ csp: false });
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn });
    expect(v.some((x) => !x.ok && x.nombre === "csp")).toBe(true);
  });

  it("fuera de demo omite el chequeo de PII y lo dice (no da falso verde)", async () => {
    const { fetchFn, llamadas } = crearFetch({ modo: "produccion", pagina: "<p>maria@gmail.com</p>" });
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn });
    expect(v.find((x) => x.nombre === "pii")?.detalle).toContain("omitido");
    expect(llamadas).not.toContain("/mapa");
    expect(v.filter((x) => !x.ok)).toEqual([]);
  });

  it("sin servicio: falla cerrado con un solo veredicto de salud", async () => {
    const fetchFn = (async () => {
      throw new Error("ECONNREFUSED");
    }) as typeof fetch;
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn });
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ nombre: "salud", ok: false });
  });

  it("espera a que el contenedor arranque (reintenta hasta 200)", async () => {
    let intentos = 0;
    const { fetchFn: sano } = crearFetch();
    const fetchFn = (async (entrada: string | URL | Request, init?: RequestInit) => {
      if (String(entrada).endsWith("/api/salud") && ++intentos < 3) return Response.json({ db: "error" }, { status: 503 });
      return sano(entrada, init);
    }) as typeof fetch;
    const v = await ejecutarSmoke({ baseUrl: "http://x", fetchFn, esperaSegundos: 60, dormir: async () => {} });
    expect(intentos).toBe(3);
    expect(v.filter((x) => !x.ok)).toEqual([]);
  });
});

describe("CLI: argumentos", () => {
  it("lee flags y SMOKE_URL", () => {
    const a = leerArgumentos(["--modo-esperado", "demo", "--espera", "30", "--permitir-correo", "a@b.org", "--exigir-csp-enforce"], { SMOKE_URL: "http://h" });
    expect(a).toMatchObject({ url: "http://h", modoEsperado: "demo", esperaSegundos: 30, correosPermitidos: ["a@b.org"], exigirCspEnforce: true });
  });

  it("rechaza argumentos desconocidos, modo inválido y valores faltantes", () => {
    expect(() => leerArgumentos(["--nada"], {})).toThrow();
    expect(() => leerArgumentos(["--modo-esperado", "otro"], {})).toThrow();
    expect(() => leerArgumentos(["--url"], {})).toThrow();
    expect(() => leerArgumentos(["--espera", "-1"], {})).toThrow();
  });
});
