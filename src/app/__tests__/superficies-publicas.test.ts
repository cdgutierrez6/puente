import { createElement, type ReactNode } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { vi, describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

// El aviso de BD es async (Server Component) y se prueba aparte; aquí es un hueco sin efecto.
vi.mock("@/components/SimulacroBanner", () => ({ SimulacroBanner: () => null }));
vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "f1" }), Geist_Mono: () => ({ variable: "f2" }), Lexend: () => ({ variable: "f3" }), Source_Sans_3: () => ({ variable: "f4" }) }));
// connection() solo existe dentro de una petición de Next; aquí se resuelve al instante.
// El router solo existe en el navegador; el layout raíz lo usa para conservar el país (ConservarPais).
vi.mock("next/navigation", async (original) => ({ ...(await original<typeof import("next/navigation")>()), useRouter: () => ({ push() {} }) }));
vi.mock("next/server", () => ({ connection: async () => undefined }));
const modo = vi.hoisted(() => ({ esModoDemo: vi.fn(() => true) }));
vi.mock("@/lib/modo", () => modo);

import RootLayout from "@/app/layout";
import PublicLayout from "@/app/(public)/layout";
import AuthLayout from "@/app/(auth)/layout";
import SeguimientoLayout, { metadata as metaSeguimiento } from "@/app/seguimiento/layout";
import NotFound from "@/app/not-found";
import ErrorPage from "@/app/error";
import GlobalError from "@/app/global-error";
import { RUTAS_INDEXABLES, RUTAS_PUBLICAS_NO_INDEXABLES } from "@/lib/sitio";

const DIR_APP = join(process.cwd(), "src", "app");
const cuerpo = createElement("main", null, "contenido");

/**
 * Renderiza la cadena raíz -> layout público -> página, como lo hace Next. Los layouts son async
 * (await connection(), para que sean dinámicos y reciban el nonce de la CSP), así que se usa el
 * renderer por streaming y se espera a que todo termine.
 */
const renderRuta = async (layout: (p: { children: ReactNode }) => ReactNode): Promise<string> => {
  const raiz = RootLayout as unknown as (p: { children: ReactNode }) => ReactNode;
  const flujo = await renderToReadableStream(
    createElement(raiz, null, createElement(layout as never, null, cuerpo)),
  );
  await flujo.allReady;
  return new Response(flujo).text();
};

describe("toda superficie pública lleva el 123 y el aviso de demo", () => {
  const casos: Array<[string, (p: { children: ReactNode }) => ReactNode]> = [
    ["(public): home, mapa, solicitar, recursos…", PublicLayout],
    ["/seguimiento/[token]", SeguimientoLayout],
    ["/ingresar", AuthLayout],
  ];

  it.each(casos)("%s", async (_nombre, layout) => {
    const out = await renderRuta(layout);
    expect(out).toContain('href="tel:123"');
    expect(out).toContain("Llama al 123");
    expect(out).toContain("Proyecto completo, sin datos reales");
    expect(out).toContain("contenido");
  });

  it("not-found y error llevan su propio 123 y salida a /recursos", () => {
    const nf = renderToStaticMarkup(createElement(NotFound));
    expect(nf).toContain('href="tel:123"');
    expect(nf).toContain('href="/recursos"');
    const er = renderToStaticMarkup(createElement(ErrorPage, { error: new Error("x"), reset: () => undefined }));
    expect(er).toContain('href="tel:123"');
    expect(er).toContain('href="/recursos"');
  });

  it("global-error (sin layout raíz) conserva el 123 y trae su propio <html>", () => {
    const out = renderToStaticMarkup(createElement(GlobalError, { error: new Error("x"), reset: () => undefined }));
    expect(out).toContain('href="tel:123"');
    expect(out).toContain("<html");
  });

  it("fuera de demo el layout raíz no muestra el aviso de demo, pero el 123 sigue", async () => {
    modo.esModoDemo.mockReturnValueOnce(false);
    const out = await renderRuta(PublicLayout);
    expect(out).not.toContain("Proyecto completo, sin datos reales");
    expect(out).toContain('href="tel:123"');
  });
});

describe("invariantes de /seguimiento (el token es una credencial en la URL)", () => {
  it("el layout fija noindex, no-referrer y sin canonical", () => {
    expect(metaSeguimiento.robots).toMatchObject({ index: false, follow: false });
    expect(metaSeguimiento.referrer).toBe("no-referrer");
    expect(metaSeguimiento.alternates?.canonical).toBeUndefined();
  });
});

// --- Inventario de rutas: protege contra páginas públicas nuevas sin 123 ni decisión de SEO ---

function paginas(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return nombre === "__tests__" ? [] : paginas(ruta);
    return nombre === "page.tsx" ? [ruta] : [];
  });
}

/** Segmentos de URL de una página: quita los grupos (x) y conserva [dinamicos]. */
function segmentosUrl(archivo: string): string[] {
  return relative(DIR_APP, join(archivo, "..")).split(sep).filter((s) => s && !/^\(.*\)$/.test(s));
}

/** Layouts que envuelven a la página, de la raíz hacia abajo. */
function layoutsDe(archivo: string): string[] {
  const partes = relative(DIR_APP, join(archivo, "..")).split(sep).filter(Boolean);
  const dirs = [DIR_APP, ...partes.map((_, i) => join(DIR_APP, ...partes.slice(0, i + 1)))];
  return dirs.map((d) => join(d, "layout.tsx")).filter((f) => { try { return statSync(f).isFile(); } catch { return false; } });
}

const PRIVADAS = ["panel", "api"];
const todas = paginas(DIR_APP).map((archivo) => ({ archivo, url: "/" + segmentosUrl(archivo).join("/") }));
const publicas = todas.filter((p) => !PRIVADAS.includes(segmentosUrl(p.archivo)[0] ?? ""));

describe("inventario de rutas públicas (src/app)", () => {
  it("encuentra páginas (el recorrido no está vacío)", () => {
    expect(publicas.length).toBeGreaterThanOrEqual(8);
  });

  it.each(publicas.map((p) => [p.url, p] as const))("%s: algún layout de su cadena monta el 123", (_url, p) => {
    const fuentes = [...layoutsDe(p.archivo), p.archivo].map((f) => readFileSync(f, "utf8"));
    expect(fuentes.some((s) => /\b(BandasPublicas|SafetyBanner)\b/.test(s))).toBe(true);
  });

  it.each(publicas.filter((p) => !p.url.startsWith("/seguimiento")).map((p) => [p.url, p] as const))(
    "%s: está declarada como indexable o como no indexable (decisión de SEO explícita)",
    (url) => {
      const declaradas: readonly string[] = [...RUTAS_INDEXABLES, ...RUTAS_PUBLICAS_NO_INDEXABLES];
      expect(declaradas).toContain(url);
    },
  );

  it("toda ruta declarada en lib/sitio.ts existe como página (sin enlaces rotos en el sitemap)", () => {
    const existentes = new Set(todas.map((p) => p.url));
    for (const ruta of [...RUTAS_INDEXABLES, ...RUTAS_PUBLICAS_NO_INDEXABLES]) expect(existentes.has(ruta)).toBe(true);
  });
});
