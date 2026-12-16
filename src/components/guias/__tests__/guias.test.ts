import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { IDS_AMENAZA } from "@/content/amenazas";
import { encontrarJerga, PROMESAS_PROHIBIDAS } from "@/content/glosario";
import { GUIA_SEGURIDAD } from "@/content/informacion";
import { AVISO_NO_OFICIAL_DEL_PAIS, AVISO_PENDIENTE_REVISION } from "@/content/guias/tipos";
import { aConsejo, aFuente, datosValidos, firmar, HOY, ROLES_BASE } from "@/content/guias/__tests__/fixtures";
import { AMENAZAS_VISIBLES, amenazaDeSlug, NOMBRE_DE_AMENAZA, rutaDeGuia, slugDeAmenaza } from "../amenazas-visibles";
import { armarGuiaDeAmenaza } from "../armar-guia";
import { GuiaAmenaza } from "../GuiaAmenaza";
import { SelectorAmenaza } from "../SelectorAmenaza";
import { regionValida } from "../SelectorRegionTsunami";

vi.mock("@/lib/modo", () => ({ esModoDemo: () => true }));

// El selector de amenazas de /recursos es de la UI v2 (ADR-0007); con v1 la página es la de antes.
const ui = vi.hoisted(() => ({ v2: true }));
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => ui.v2 }));

const CTX = { pais: "CO", idioma: "es" as const, hoy: HOY };
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("slugs y nombres", () => {
  it("toda amenaza del catálogo (menos OTRO) tiene nombre, y OTRO no se ofrece", () => {
    expect([...AMENAZAS_VISIBLES].sort()).toEqual(IDS_AMENAZA.filter((i) => i !== "OTRO").sort());
    for (const id of AMENAZAS_VISIBLES) expect(NOMBRE_DE_AMENAZA[id]).toBeTruthy();
    expect(amenazaDeSlug("otro")).toBeNull();
  });

  it("el slug es único y ida y vuelta", () => {
    const slugs = AMENAZAS_VISIBLES.map(slugDeAmenaza);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const id of AMENAZAS_VISIBLES) expect(amenazaDeSlug(slugDeAmenaza(id))).toBe(id);
    expect(rutaDeGuia("ERUPCION_VOLCANICA")).toBe("/recursos/erupcion-volcanica");
    expect(amenazaDeSlug("no-existe")).toBeNull();
  });

  it("los nombres no usan jerga ni promesas de la lista negra", () => {
    for (const id of AMENAZAS_VISIBLES) expect(encontrarJerga(NOMBRE_DE_AMENAZA[id])).toEqual([]);
  });
});

describe("armarGuiaDeAmenaza con el registro REAL (0 consejos publicados)", () => {
  it.each(AMENAZAS_VISIBLES.map((i) => [i]))("%s: pendiente de revisión, con enlace a la autoridad", (id) => {
    const g = armarGuiaDeAmenaza(id, CTX);
    expect(g.estado).toBe("pendiente");
    if (g.estado === "pendiente") {
      expect(g.aviso).toBe(AVISO_PENDIENTE_REVISION);
      // El catálogo no trae fuente oficial para INCENDIO (urbano): no se inventa una, la página lo dice.
      if (g.autoridad) expect(g.autoridad.url).toMatch(/^https:\/\//);
      else expect(id).toBe("INCENDIO");
    }
    const out = html(createElement(GuiaAmenaza, { guia: g }));
    expect(out).toContain("Pendiente de revisión por un experto");
    expect(out).toContain("Guía en revisión");
    if (g.autoridad) expect(out).toContain(`href="${g.autoridad.url.replaceAll("&", "&amp;")}"`);
    else expect(out).toContain("No tenemos una página oficial confirmada");
  });
});

describe("armarGuiaDeAmenaza con consejos de PRUEBA (camino feliz; fixtures, no producción)", () => {
  it("un consejo publicado y firmado se muestra; uno en borrador no", () => {
    const ok = datosValidos();
    const borrador = aConsejo({ id: "sismo.durante.borrador", estado: "borrador", texto: { es: "Texto sin firma que no debe salir." } });
    const datos = { ...ok, consejos: [ok.consejo, borrador] };
    const g = armarGuiaDeAmenaza("SISMO", CTX, datos);
    expect(g.estado).toBe("publicada");
    const out = html(createElement(GuiaAmenaza, { guia: g }));
    expect(out).toContain("Cúbrete la cabeza");
    expect(out).not.toContain("Texto sin firma");
    // las fases sin consejos se declaran pendientes, no se omiten en silencio
    expect(out).toContain(AVISO_PENDIENTE_REVISION);
    expect(out).toContain("Durante: qué hacer");
  });

  it("un consejo global muestra que no es oficial del país", () => {
    const c = aConsejo({ ambito: { pais: "global" }, dependePais: true });
    const g = armarGuiaDeAmenaza("SISMO", CTX, { consejos: [c], revisiones: firmar(c, ROLES_BASE), fuentes: [aFuente()] });
    expect(html(createElement(GuiaAmenaza, { guia: g }))).toContain(AVISO_NO_OFICIAL_DEL_PAIS);
  });

  it("un consejo con ámbito regional solo sale si la región coincide (caso tsunami/Pacífico)", () => {
    const c = aConsejo({ ambito: { pais: "CO", regiones: ["52"] } });
    const datos = { consejos: [c], revisiones: firmar(c, ROLES_BASE), fuentes: [aFuente()] };
    expect(armarGuiaDeAmenaza("SISMO", CTX, datos).estado).toBe("pendiente");
    expect(armarGuiaDeAmenaza("SISMO", { ...CTX, region: "11" }, datos).estado).toBe("pendiente");
    expect(armarGuiaDeAmenaza("SISMO", { ...CTX, region: "52" }, datos).estado).toBe("publicada");
  });

  it("una amenaza propuesta (aún no es TipoIncidente) queda pendiente aunque haya consejos", () => {
    const d = datosValidos();
    expect(armarGuiaDeAmenaza("TSUNAMI", CTX, d).estado).toBe("pendiente");
  });
});

describe("regionValida", () => {
  it("solo acepta los departamentos listados", () => {
    expect(regionValida("52")).toBe("52");
    expect(regionValida("11")).toBeUndefined();
    expect(regionValida("<script>")).toBeUndefined();
    expect(regionValida(undefined)).toBeUndefined();
  });
});

describe("invariantes de la superficie", () => {
  const pendiente = html(createElement(GuiaAmenaza, { guia: armarGuiaDeAmenaza("INUNDACION", CTX) }));
  const selector = html(createElement(SelectorAmenaza));

  it("el número local de emergencia va ANTES del contenido de la guía", () => {
    expect(pendiente.indexOf("tel:")).toBeGreaterThanOrEqual(0);
    expect(pendiente.indexOf("tel:")).toBeLessThan(pendiente.indexOf("Pendiente de revisión"));
  });

  it("dice que la web es apoyo y no promete rescate, tiempos ni patrocinio", () => {
    expect(pendiente).toContain("no dependas de esta página");
    for (const t of [...PROMESAS_PROHIBIDAS, "patrocin", "donar", "/apoyar", "sponsors"]) {
      expect((pendiente + selector).toLowerCase()).not.toContain(t.toLowerCase());
    }
  });

  it("no usa rojo (reservado a emergencia)", () => {
    expect(pendiente + selector).not.toMatch(/\b(?:bg|text|border)-red-/);
  });

  it("el selector enlaza a toda amenaza visible, con áreas táctiles de 44 px", () => {
    for (const id of AMENAZAS_VISIBLES) expect(selector).toContain(`href="${rutaDeGuia(id)}"`);
    expect(selector).toContain("min-h-11");
  });
});

describe("páginas", () => {
  it("con v1, /recursos conserva la página de antes y no muestra el selector", async () => {
    ui.v2 = false;
    try {
      const { default: Recursos } = await import("@/app/(public)/recursos/page");
      const out = html(createElement(Recursos as () => never));
      for (const g of GUIA_SEGURIDAD) expect(out).toContain(g.categoria);
      expect(out).not.toContain('href="/recursos/sismo"');
    } finally {
      ui.v2 = true;
    }
  });

  it("el contenido de sismo existente sigue en /recursos y se suma el selector", async () => {
    const { default: Recursos } = await import("@/app/(public)/recursos/page");
    const out = html(createElement(Recursos as () => never));
    for (const g of GUIA_SEGURIDAD) expect(out).toContain(g.categoria);
    expect(out).toContain('id="guia-sismo"');
    expect(out).toContain("¿Qué está pasando?");
    expect(out).toContain('href="/recursos/sismo"');
  });

  it("/recursos/[amenaza]: guía pendiente para un slug válido y 404 para uno desconocido", async () => {
    const { default: Pagina } = await import("@/app/(public)/recursos/[amenaza]/page");
    const el = await Pagina({ params: Promise.resolve({ amenaza: "inundacion" }), searchParams: Promise.resolve({}) });
    const out = html(el);
    expect(out).toContain('<main id="contenido"');
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain("Pendiente de revisión por un experto");
    await expect(
      Pagina({ params: Promise.resolve({ amenaza: "marte" }), searchParams: Promise.resolve({}) }),
    ).rejects.toThrow();
  });

  it("/recursos/tsunami pregunta el departamento", async () => {
    const { default: Pagina } = await import("@/app/(public)/recursos/[amenaza]/page");
    const el = await Pagina({ params: Promise.resolve({ amenaza: "tsunami" }), searchParams: Promise.resolve({ region: "52" }) });
    const out = html(el);
    expect(out).toContain("¿En qué departamento estás?");
    expect(out).toContain("costa del Pacífico");
  });
});
