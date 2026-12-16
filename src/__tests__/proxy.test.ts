import { describe, it, expect, beforeAll, vi } from "vitest";
import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import { decode, encode } from "@auth/core/jwt";
import { authConfig } from "@/lib/auth.config";

/**
 * Contrato del proxy (antes middleware): matriz ruta x sesión x rol, CSP y matcher.
 *
 * LÍMITE CONOCIDO: el paquete `next-auth` (beta) no se puede importar bajo Vitest/Node (su ESM
 * pide "next/server" sin extensión), así que se sustituye SOLO la envoltura `NextAuth(...).auth`
 * por `authSimulado`. Todo lo demás es real: el JWT se acuña y se verifica con `@auth/core/jwt`
 * (firma, secreto y expiración reales), la decisión de acceso la toma el callback `authorized`
 * REAL de `authConfig`, y `proxy.ts` es el real. Lo que NO prueba es el pegamento interno de
 * Auth.js (cookie por defecto, redirección con callbackUrl): eso lo cubre el E2E de Playwright.
 */

const COOKIE = "authjs.session-token";

/** Réplica mínima del contrato observable de `auth` sin handler: redirige o deja continuar. */
async function authSimulado(req: NextRequest): Promise<Response> {
  const bruto = req.cookies.get(COOKIE)?.value;
  let usuario: Record<string, unknown> | null = null;
  if (bruto) {
    // `decode` devuelve null o lanza con firma inválida/expirada: ambos = sin sesión.
    usuario = await decode({ token: bruto, secret: process.env.AUTH_SECRET!, salt: COOKIE }).catch(() => null);
  }
  const auth = usuario ? { user: { id: usuario.sub, rol: usuario.rol } } : null;
  const permitido = authConfig.callbacks.authorized({ auth, request: req } as never);
  if (permitido) return NextResponse.next();
  const destino = new URL(authConfig.pages.signIn, req.nextUrl.origin);
  destino.searchParams.set("callbackUrl", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(destino);
}

vi.mock("next-auth", () => ({ default: () => ({ auth: authSimulado }) }));

const { default: proxy, config } = await import("../proxy");

const ORIGEN = "http://localhost:3000";
const ev = { waitUntil: () => undefined, passThroughOnException: () => undefined } as unknown as NextFetchEvent;

async function cookieDeSesion(claims: Record<string, unknown>, opciones: { secreto?: string; expEnSeg?: number } = {}) {
  const secret = opciones.secreto ?? process.env.AUTH_SECRET!;
  const token = await encode({
    token: { sub: "u1", ...claims },
    secret,
    salt: COOKIE,
    maxAge: opciones.expEnSeg ?? 3600,
  });
  return `${COOKIE}=${token}`;
}

function pedir(ruta: string, cookie?: string) {
  return new NextRequest(`${ORIGEN}${ruta}`, { headers: cookie ? { cookie } : {} });
}

/** Destino de la redirección o null si la respuesta no redirige. */
function destino(res: Response): URL | null {
  const loc = res.headers.get("location");
  return loc ? new URL(loc, ORIGEN) : null;
}

const RUTAS_PANEL = ["/panel", "/panel/zonas", "/panel/relay/abc", "/panel/algo.con.punto"];
const ROLES_OPERATIVOS = ["VOLUNTARIO", "COORDINADOR", "ADMIN"] as const;

let cookieVoluntario: string;
beforeAll(async () => {
  cookieVoluntario = await cookieDeSesion({ rol: "VOLUNTARIO", organizacionId: "o1" });
});

describe("proxy: /panel sin sesión", () => {
  it.each(RUTAS_PANEL)("%s redirige a /ingresar", async (ruta) => {
    const res = await proxy(pedir(ruta), ev);
    const url = destino(res);
    expect(url?.pathname).toBe("/ingresar");
    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
  });

  it("una cookie con basura o firmada con otro secreto no abre el panel", async () => {
    for (const cookie of [`${COOKIE}=basura`, await cookieDeSesion({ rol: "ADMIN" }, { secreto: "otro-secreto-distinto-0000" })]) {
      const res = await proxy(pedir("/panel", cookie), ev);
      expect(destino(res)?.pathname).toBe("/ingresar");
    }
  });

  it("un JWT expirado (token vencido durante la sesión) redirige a /ingresar", async () => {
    const vencida = await cookieDeSesion({ rol: "VOLUNTARIO" }, { expEnSeg: -60 });
    expect(destino(await proxy(pedir("/panel", vencida), ev))?.pathname).toBe("/ingresar");
  });
});

describe("proxy: /panel con sesión (ruta x rol)", () => {
  for (const rol of ROLES_OPERATIVOS) {
    it.each(RUTAS_PANEL)(`rol ${rol}: %s pasa`, async (ruta) => {
      const res = await proxy(pedir(ruta, await cookieDeSesion({ rol })), ev);
      expect(destino(res)).toBeNull();
      expect(res.headers.get("x-middleware-next")).toBe("1");
    });
  }

  it.each(RUTAS_PANEL)("rol PUBLICO: %s NO pasa", async (ruta) => {
    const res = await proxy(pedir(ruta, await cookieDeSesion({ rol: "PUBLICO" })), ev);
    expect(destino(res)?.pathname).toBe("/ingresar");
  });

  it("sesión sin rol en el token no pasa (fail-closed)", async () => {
    const res = await proxy(pedir("/panel", await cookieDeSesion({})), ev);
    expect(destino(res)?.pathname).toBe("/ingresar");
  });
});

describe("proxy: rutas públicas", () => {
  it.each(["/", "/mapa", "/ingresar", "/seguimiento/tok"])("%s pasa sin sesión", async (ruta) => {
    const res = await proxy(pedir(ruta), ev);
    expect(destino(res)).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });

  it("/ingresar con sesión vigente NO redirige desde el proxy (lo decide la página, no el proxy)", async () => {
    // TC-AUTH-NAV 1: el proxy solo protege /panel. La redirección "autenticado en /ingresar -> home"
    // vive en la página; este test fija que el proxy no la hace por su cuenta, para que si alguien
    // la mueve aquí lo haga a propósito y actualice el contrato.
    const res = await proxy(pedir("/ingresar", cookieVoluntario), ev);
    expect(destino(res)).toBeNull();
  });
});

describe("proxy: tras logout (cookie ausente) no se vuelve al panel", () => {
  it("con sesión pasa; sin la cookie (logout) la misma ruta redirige", async () => {
    expect(destino(await proxy(pedir("/panel", cookieVoluntario), ev))).toBeNull();
    expect(destino(await proxy(pedir("/panel"), ev))?.pathname).toBe("/ingresar");
  });
});

describe("proxy: CSP por petición", () => {
  const nombre = "content-security-policy-report-only";

  it("emite CSP con nonce y lo pasa a Next por cabecera de petición", async () => {
    const res = await proxy(pedir("/mapa"), ev);
    const csp = res.headers.get(nombre) ?? "";
    expect(csp).toMatch(/'nonce-[A-Za-z0-9+/=]+'/);
    // Next lee el nonce de las cabeceras que el proxy REENVÍA a la petición.
    expect(res.headers.get("x-middleware-override-headers")).toContain("x-nonce");
  });

  it("el nonce es distinto en cada petición", async () => {
    const n = async () => /'nonce-([^']+)'/.exec((await proxy(pedir("/mapa"), ev)).headers.get(nombre) ?? "")?.[1];
    const [a, b] = [await n(), await n()];
    expect(a).toBeTruthy();
    expect(a).not.toBe(b);
  });

  it("la respuesta del panel autorizado también lleva CSP", async () => {
    const res = await proxy(pedir("/panel", cookieVoluntario), ev);
    expect(res.headers.get(nombre)).toContain("nonce-");
  });
});

describe("proxy: matcher", () => {
  const [matcherPanel, matcherPublico] = config.matcher;
  const casa = (patron: string, ruta: string) => new RegExp(`^${patron.replace(/:path\*/, ".*")}$`).test(ruta);

  it("conserva /panel/:path* literal como garantía explícita", () => {
    expect(matcherPanel).toBe("/panel/:path*");
  });

  it("el patrón público excluye API, estáticos y archivos con extensión", () => {
    for (const ruta of ["/api/mapa", "/api", "/_next/static/x.js", "/_next/image", "/favicon.ico", "/logo.png"]) {
      expect(casa(matcherPublico, ruta), ruta).toBe(false);
    }
  });

  it("el patrón público cubre las páginas", () => {
    for (const ruta of ["/", "/mapa", "/ingresar", "/seguimiento/tok", "/apiary"]) {
      expect(casa(matcherPublico, ruta), ruta).toBe(true);
    }
  });
});
