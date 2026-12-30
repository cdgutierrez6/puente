import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { authConfig } from "@/lib/auth.config";
import nextConfig from "../../next.config";
import { CSP_MODO, ORIGEN_TILES, construirCsp, generarNonce, nombreHeaderCsp } from "@/lib/csp";
import proxy, { config as proxyConfig } from "@/proxy";

// next-auth no resuelve "next/server" bajo vitest (ESM sin extensión). Se sustituye SOLO su
// envoltorio por un `auth` que aplica el callback `authorized` REAL de authConfig, igual que
// Auth.js cuando no se le pasa handler propio. Así el test cubre la lógica de /panel de este
// repo y el cableado del proxy; el envoltorio de la librería no se prueba aquí.
vi.mock("next-auth", async () => {
  const { NextResponse } = await import("next/server");
  return {
    default: (cfg: typeof authConfig) => ({
      auth: async (req: NextRequest) => {
        const ok = await cfg.callbacks.authorized({ request: req, auth: null } as never);
        if (ok) return NextResponse.next();
        const destino = req.nextUrl.clone();
        destino.pathname = cfg.pages.signIn;
        return NextResponse.redirect(destino);
      },
    }),
  };
});

type Regla = { source: string; headers: { key: string; value: string }[] };

async function reglas(): Promise<Regla[]> {
  return (await nextConfig.headers!()) as Regla[];
}

function valor(regla: Regla[], source: string, key: string): string | undefined {
  return regla.find((r) => r.source === source)?.headers.find((h) => h.key === key)?.value;
}

function directivas(csp: string): Map<string, string[]> {
  return new Map(
    csp.split(";").map((d) => {
      const [nombre, ...valores] = d.trim().split(/\s+/);
      return [nombre, valores] as const;
    }),
  );
}

describe("next.config: cabeceras estáticas", () => {
  it("no anuncia el framework", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("emite las cabeceras base en todas las rutas", async () => {
    const r = await reglas();
    expect(valor(r, "/:path*", "X-Content-Type-Options")).toBe("nosniff");
    expect(valor(r, "/:path*", "X-Frame-Options")).toBe("DENY");
    expect(valor(r, "/:path*", "Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(valor(r, "/:path*", "Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(valor(r, "/:path*", "Strict-Transport-Security")).toMatch(/max-age=\d{7,}/);
  });

  it("permite micrófono (modo voz) y ubicación solo al propio sitio; cámara a nadie", async () => {
    expect(valor(await reglas(), "/:path*", "Permissions-Policy")).toBe(
      "geolocation=(self), camera=(), microphone=(self)",
    );
  });

  it("mantiene frame-ancestors 'none' ENFORCED (Report-Only lo ignora)", async () => {
    expect(valor(await reglas(), "/:path*", "Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
  });

  it.each(["/api/panel/:path*", "/api/solicitudes", "/api/seguimiento/:path*"])(
    "%s responde con Cache-Control: no-store",
    async (ruta) => {
      expect(valor(await reglas(), ruta, "Cache-Control")).toBe("no-store");
    },
  );
});

describe("CSP", () => {
  const nonce = "abc123==";
  const csp = directivas(construirCsp({ nonce }));

  it("define las directivas mínimas exigidas", () => {
    expect(csp.get("default-src")).toEqual(["'self'"]);
    expect(csp.get("frame-ancestors")).toEqual(["'none'"]);
    expect(csp.get("base-uri")).toEqual(["'none'"]);
    expect(csp.get("object-src")).toEqual(["'none'"]);
    expect(csp.get("form-action")).toEqual(["'self'"]);
    expect(csp.get("worker-src")).toEqual(["'self'", "blob:"]);
    expect(csp.get("style-src")).toEqual(["'self'", "'unsafe-inline'"]);
  });

  it("scripts: nonce + strict-dynamic y nunca unsafe-inline/unsafe-eval en producción", () => {
    const scripts = csp.get("script-src")!;
    expect(scripts).toContain(`'nonce-${nonce}'`);
    expect(scripts).toContain("'strict-dynamic'");
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts).not.toContain("'unsafe-eval'");
  });

  it("solo en desarrollo permite unsafe-eval", () => {
    const dev = directivas(construirCsp({ nonce, desarrollo: true }));
    expect(dev.get("script-src")).toContain("'unsafe-eval'");
  });

  it("autoriza el origen de tiles solo en img-src y connect-src", () => {
    expect(csp.get("img-src")).toEqual(expect.arrayContaining(["'self'", "data:", "blob:", ORIGEN_TILES]));
    expect(csp.get("connect-src")).toEqual(["'self'", ORIGEN_TILES]);
  });

  it("el origen de tiles coincide con el que usa el mapa (una sola fuente de verdad)", () => {
    const mapa = readFileSync(join(process.cwd(), "src/app/(public)/mapa/page.tsx"), "utf8");
    const origenes = [...mapa.matchAll(/https:\/\/[^/"'\s]+/g)].map((m) => m[0]);
    expect(origenes.length).toBeGreaterThan(0);
    for (const o of origenes) expect(o).toBe(ORIGEN_TILES);
  });

  it("el nonce generado es único y de al menos 128 bits", () => {
    const a = generarNonce();
    expect(a).not.toBe(generarNonce());
    expect(atob(a).length).toBeGreaterThanOrEqual(16);
  });

  it("se despliega en Report-Only hasta verificarla con navegador real", () => {
    expect(CSP_MODO).toBe("report-only");
    expect(nombreHeaderCsp()).toBe("Content-Security-Policy-Report-Only");
    expect(nombreHeaderCsp("enforce")).toBe("Content-Security-Policy");
  });
});

describe("CSP: nonce exige renderizado por petición", () => {
  const leerFuente = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");

  // Si el layout raíz dejara de ser dinámico, Next prerenderizaría HTML sin nonce y, con
  // 'strict-dynamic', la CSP en enforce bloquearía todos sus scripts.
  it("el layout raíz es dinámico (connection) y no declara revalidate/force-static", () => {
    const raiz = leerFuente("src/app/layout.tsx");
    expect(raiz).toMatch(/await connection\(\)/);
    for (const ruta of ["src/app/layout.tsx", "src/app/(public)/layout.tsx"]) {
      expect(leerFuente(ruta), ruta).not.toMatch(/export const (revalidate|dynamic)\s*=\s*(\d+|"force-static")/);
    }
  });

  it("las páginas públicas no vuelven a ser estáticas", () => {
    expect(leerFuente("src/app/(public)/layout.tsx")).toMatch(/await connection\(\)/);
    expect(leerFuente("src/app/seguimiento/layout.tsx")).toMatch(/await connection\(\)/);
  });
});

describe("proxy", () => {
  function patronesMatcher(): RegExp[] {
    return (proxyConfig.matcher as string[]).map(
      (m) => new RegExp(`^${m.replace(/\/:path\*$/, "(?:/.*)?")}$`),
    );
  }
  const cubierta = (ruta: string) => patronesMatcher().some((re) => re.test(ruta));

  it("conserva el matcher de /panel y añade las páginas públicas", () => {
    expect(proxyConfig.matcher).toContain("/panel/:path*");
    for (const ruta of ["/panel", "/panel/casos", "/panel/casos/x.y", "/", "/mapa", "/seguimiento/abc"]) {
      expect(cubierta(ruta), ruta).toBe(true);
    }
  });

  it("no procesa API ni assets estáticos", () => {
    for (const ruta of ["/api/mapa", "/_next/static/a.js", "/_next/image", "/favicon.ico", "/logo.png"]) {
      expect(cubierta(ruta), ruta).toBe(false);
    }
  });

  it("una página pública recibe CSP con nonce distinto por petición", async () => {
    const nombre = nombreHeaderCsp(CSP_MODO);
    const a = await proxy(new NextRequest("http://localhost/mapa"), {} as never);
    const b = await proxy(new NextRequest("http://localhost/mapa"), {} as never);
    const cspA = a.headers.get(nombre)!;
    expect(cspA).toContain("'strict-dynamic'");
    expect(cspA).not.toBe(b.headers.get(nombre));
    // El nonce llega a Next como cabecera de petición reescrita.
    expect(a.headers.get("x-middleware-override-headers")).toContain("x-nonce");
  });

  it("authConfig sigue protegiendo /panel y deja pasar lo público", async () => {
    const autorizar = authConfig.callbacks.authorized as (a: unknown) => boolean;
    const req = (p: string) => ({ nextUrl: new URL(`http://localhost${p}`) });
    expect(autorizar({ auth: null, request: req("/panel") })).toBe(false);
    expect(autorizar({ auth: { user: { rol: "PUBLICO" } }, request: req("/panel") })).toBe(false);
    expect(autorizar({ auth: { user: { rol: "COORDINADOR" } }, request: req("/panel") })).toBe(true);
    expect(autorizar({ auth: null, request: req("/mapa") })).toBe(true);
  });

  it("/panel sin sesión redirige a /ingresar y no sirve contenido", async () => {
    const res = await proxy(new NextRequest("http://localhost/panel/casos"), {} as never);
    expect(res.status).toBeGreaterThanOrEqual(300);
    expect(res.status).toBeLessThan(400);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/ingresar");
  });
});
