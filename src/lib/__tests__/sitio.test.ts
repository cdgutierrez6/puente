import { vi, describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const modo = vi.hoisted(() => ({ esModoDemo: vi.fn(() => true) }));
vi.mock("@/lib/modo", () => modo);

import {
  COLOR_MARCA,
  PREFIJOS_NO_RASTREABLES,
  RUTAS_INDEXABLES,
  RUTAS_PUBLICAS_NO_INDEXABLES,
  resolverUrlSitio,
} from "@/lib/sitio";
import sitemap from "@/app/sitemap";
import { RUTAS_NUEVAS_R2 } from "../../../e2e/support/navegacion";
import robots from "@/app/robots";
import manifest from "@/app/manifest";
import { generateMetadata, viewport } from "@/app/layout";

vi.mock("next/font/google", () => ({ Geist: () => ({ variable: "f1" }), Geist_Mono: () => ({ variable: "f2" }), Lexend: () => ({ variable: "f3" }), Source_Sans_3: () => ({ variable: "f4" }) }));

beforeEach(() => modo.esModoDemo.mockReset());

describe("resolverUrlSitio", () => {
  it("AUTH_URL gana sobre el host de Vercel", () => {
    expect(resolverUrlSitio("https://puente.org", "x.vercel.app").origin).toBe("https://puente.org");
  });
  it("usa el dominio de producción que inyecta Vercel (sin esquema)", () => {
    expect(resolverUrlSitio(undefined, "puente.vercel.app").origin).toBe("https://puente.vercel.app");
  });
  it("cae a localhost", () => {
    expect(resolverUrlSitio(undefined, undefined).origin).toBe("http://localhost:3000");
  });
});

describe("sitemap", () => {
  it("fuera de demo lista solo las rutas indexables, con URL absoluta, sin privadas", () => {
    modo.esModoDemo.mockReturnValue(false);
    const urls = sitemap().map((e) => new URL(e.url));
    expect(urls.map((u) => u.pathname)).toEqual([...RUTAS_INDEXABLES]);
    for (const u of urls) {
      expect(u.protocol).toMatch(/^https?:$/);
      expect(PREFIJOS_NO_RASTREABLES.some((p) => u.pathname.startsWith(p))).toBe(false);
    }
  });
  it("en demo va vacío (no se anuncia lo que está en noindex)", () => {
    modo.esModoDemo.mockReturnValue(true);
    expect(sitemap()).toEqual([]);
  });
  it("las listas indexable / no indexable no se solapan ni tocan prefijos privados", () => {
    const solape = RUTAS_INDEXABLES.filter((r) => (RUTAS_PUBLICAS_NO_INDEXABLES as readonly string[]).includes(r));
    expect(solape).toEqual([]);
    for (const r of RUTAS_INDEXABLES) expect(PREFIJOS_NO_RASTREABLES.some((p) => r.startsWith(p))).toBe(false);
  });
});

describe("rutas nuevas de la Ronda 2", () => {
  const INDEXABLES_NUEVAS = ["/sos", "/apoyar", "/para-empresas", "/hoja-de-ruta", "/transparencia"];

  it("entran al sitemap fuera de demo", () => {
    modo.esModoDemo.mockReturnValue(false);
    const rutas = sitemap().map((e) => new URL(e.url).pathname);
    expect(rutas).toEqual(expect.arrayContaining(INDEXABLES_NUEVAS));
  });
  it("/demo/panel es pública pero NUNCA va al sitemap (datos de ejemplo)", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(RUTAS_PUBLICAS_NO_INDEXABLES).toContain("/demo/panel");
    expect(sitemap().map((e) => new URL(e.url).pathname)).not.toContain("/demo/panel");
  });
  it("la lista de e2e/support/navegacion.ts coincide con lo declarado en sitio.ts", () => {
    const declaradas: readonly string[] = [...RUTAS_INDEXABLES, ...RUTAS_PUBLICAS_NO_INDEXABLES];
    for (const ruta of RUTAS_NUEVAS_R2) expect(declaradas).toContain(ruta);
  });
});

describe("robots", () => {
  it.each([true, false])("bloquea /panel, /api y /seguimiento (demo=%s)", (demo) => {
    modo.esModoDemo.mockReturnValue(demo);
    const regla = [robots().rules].flat()[0];
    expect(regla.disallow).toEqual(expect.arrayContaining(["/panel", "/api", "/seguimiento"]));
  });
  it("en demo NO bloquea todo el sitio (el noindex debe poder leerse) ni anuncia sitemap", () => {
    modo.esModoDemo.mockReturnValue(true);
    const r = robots();
    expect([r.rules].flat()[0].disallow).not.toContain("/");
    expect(r.sitemap).toBeUndefined();
  });
  it("fuera de demo anuncia el sitemap", () => {
    modo.esModoDemo.mockReturnValue(false);
    expect(robots().sitemap).toMatch(/\/sitemap\.xml$/);
  });
});

describe("metadata raíz", () => {
  it("demo: noindex global; piloto/producción: indexable", () => {
    modo.esModoDemo.mockReturnValue(true);
    expect(generateMetadata().robots).toMatchObject({ index: false, follow: false });
    modo.esModoDemo.mockReturnValue(false);
    expect(generateMetadata().robots).toMatchObject({ index: true, follow: true });
  });
  it("define metadataBase y canonical autorreferente", () => {
    modo.esModoDemo.mockReturnValue(false);
    const m = generateMetadata();
    expect(m.metadataBase).toBeInstanceOf(URL);
    expect(m.alternates?.canonical).toBe("./");
  });
  it("el viewport no bloquea el zoom y cubre la muesca", () => {
    expect(viewport.viewportFit).toBe("cover");
    expect(JSON.stringify(viewport)).not.toMatch(/maximumScale|userScalable/);
  });
});

describe("manifest", () => {
  it("es instalable: nombre, start_url, standalone e iconos 192/512 + maskable", () => {
    const m = manifest();
    expect(m.start_url).toBe("/");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe(COLOR_MARCA);
    const tamanos = (m.icons ?? []).map((i) => i.sizes);
    expect(tamanos).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect((m.icons ?? []).some((i) => i.purpose === "maskable")).toBe(true);
  });
  it("todos los iconos del manifest existen en public/", () => {
    for (const icono of manifest().icons ?? []) {
      expect(() => readFileSync(join(process.cwd(), "public", icono.src))).not.toThrow();
    }
  });
});

// --- Tokens de diseño: lo frágil se prueba, no se comenta ---

const css = readFileSync(join(process.cwd(), "src", "app", "globals.css"), "utf8");

const luminancia = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string): number => {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};
const token = (nombre: string): string => {
  const m = css.match(new RegExp(`--${nombre}:\\s*(#[0-9a-fA-F]{6})`));
  if (!m) throw new Error(`token --${nombre} no encontrado en globals.css`);
  return m[1];
};

describe("tokens de globals.css", () => {
  it("--color-marca coincide con COLOR_MARCA (una sola fuente de verdad)", () => {
    expect(token("color-marca").toLowerCase()).toBe(COLOR_MARCA.toLowerCase());
  });
  it("el texto secundario cumple WCAG AA (>=4,5:1) sobre blanco y sobre gray-50", () => {
    for (const nombre of ["color-tinta-suave", "color-gray-500", "color-gray-400"]) {
      expect(contraste(token(nombre), "#ffffff")).toBeGreaterThanOrEqual(4.5);
      expect(contraste(token(nombre), "#f9fafb")).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("texto blanco sobre la marca cumple AA (banda del 123)", () => {
    expect(contraste("#ffffff", token("color-marca"))).toBeGreaterThanOrEqual(4.5);
  });
  it("el foco usa doble anillo y el suelo de 12 px sigue vigente", () => {
    expect(css).toMatch(/:focus-visible\s*{[^}]*outline:[^}]*box-shadow:/);
    expect(css).toMatch(/text-\\\[10px\\\][^{]*{[^}]*font-size:\s*0\.75rem/);
  });
  it("la elevación son sombras en capas (>=2 capas por token)", () => {
    for (const n of [2, 3]) {
      const m = css.match(new RegExp(`--shadow-elev-${n}:([^;]+);`));
      expect(m?.[1].split("rgb(").length).toBeGreaterThanOrEqual(3);
    }
  });
});
