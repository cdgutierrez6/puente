import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/(auth)/ingresar/demo-acciones", () => ({ entrarComoDemo: vi.fn() }));

import { elegirPortada } from "../elegir-portada";
import { PortadaVitrina } from "../PortadaVitrina";
import { HeroePuente } from "../HeroePuente";
import * as contenido from "../contenido";
import { URL_SPONSORS } from "../enlaces";
import { ANCHOS, ILUSTRACIONES, ROTULO_IA, rutaDeImagen } from "../imagenes";

const html = renderToStaticMarkup(createElement(PortadaVitrina));
const carpeta = join(__dirname, "..");
// Sin CR: con `core.autocrlf` (Windows) las expresiones de abajo dejaban de reconocer los bloques.
const fuente = (f: string) => readFileSync(join(carpeta, f), "utf8").replace(/\r\n/g, "\n");

describe("enlace del 123 de la portada", () => {
  it("su nombre accesible CONTIENE el texto visible (WCAG 2.5.3)", () => {
    const { accion, etiquetaAccesible } = contenido.LINEA_EMERGENCIA;
    expect(etiquetaAccesible.toLowerCase()).toContain(accion.toLowerCase());
  });
});

describe("elegirPortada", () => {
  it("la vitrina solo sale en demo CON v2", () => {
    expect(elegirPortada({ demo: true, uiV2: true })).toBe("vitrina");
  });
  it.each([
    [true, false],
    [false, true],
    [false, false],
  ])("demo=%s v2=%s conserva la portada de la persona afectada", (demo, uiV2) => {
    expect(elegirPortada({ demo, uiV2 })).toBe("persona-afectada");
  });
});

describe("PortadaVitrina", () => {
  it("tiene un solo h1 y main con id para 'saltar al contenido'", () => {
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<main id="contenido"');
  });

  it("el 123 está en la primera pantalla, ANTES del h1, como enlace tel:", () => {
    const iTel = html.indexOf('href="tel:123"');
    expect(iTel).toBeGreaterThan(-1);
    expect(iTel).toBeLessThan(html.indexOf("<h1"));
  });

  it("la foto del héroe va en el documento justo después del h1 y antes del apoyo (teléfono)", () => {
    const iFoto = html.indexOf("/portada/entrega-");
    expect(iFoto).toBeGreaterThan(html.indexOf("</h1>"));
    expect(iFoto).toBeLessThan(html.indexOf(contenido.HEROE.descripcion));
    expect(iFoto).toBeLessThan(html.indexOf(contenido.ACCIONES_HEROE.apoyar));
  });

  it("orden de CTA: apoyar, probar la demo, empresas", () => {
    const orden = [contenido.ACCIONES_HEROE.apoyar, contenido.ACCIONES_HEROE.probar, contenido.ACCIONES_HEROE.empresas].map((t) => html.indexOf(t));
    expect(orden.every((i) => i > -1)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it("apoya vía GitHub Sponsors con enlace externo seguro y NO crea formularios de pago", () => {
    expect(html).toMatch(new RegExp(`href="${URL_SPONSORS.replace(/[/.]/g, "\\$&")}"[^>]*rel="noopener noreferrer"`));
    expect(html).not.toContain("<form");
  });

  it("la invitación a apoyar lleva siempre la aclaración 'no es donar a damnificados'", () => {
    expect(html).toContain(contenido.APOYO.aclaracion);
    // Y pegada al botón del héroe: después de «Apoyar» y antes de cualquier otra acción.
    const i = html.indexOf(contenido.HEROE.aclaracionApoyo);
    expect(i).toBeGreaterThan(html.indexOf(contenido.ACCIONES_HEROE.apoyar));
    expect(i).toBeLessThan(html.indexOf(contenido.ACCIONES_HEROE.probar));
  });

  it("«Pedir ayuda» es el único botón relleno del héroe: apoyar no compite con ella", () => {
    const heroe = html.slice(0, html.indexOf("</section>"));
    const enlaces = [...heroe.matchAll(/<a [^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
    const rellenos = enlaces.filter((a) => /[ "]bg-\[var\(--color-accion,/.test(a));
    expect(rellenos.map((a) => a.replace(/<[^>]*>/g, ""))).toEqual(["Pedir ayuda"]);
  });

  it("junto al botón de apoyo hay un enlace a /apoyar que dice en qué se usa", () => {
    const i = html.indexOf(contenido.HEROE.enlaceUso.etiqueta);
    expect(i).toBeGreaterThan(html.indexOf(contenido.ACCIONES_HEROE.apoyar));
    expect(i).toBeLessThan(html.indexOf(contenido.ACCIONES_HEROE.probar));
    expect(html).toMatch(new RegExp(`href="/apoyar"[^>]*>${contenido.HEROE.enlaceUso.etiqueta}<`));
  });

  it("embebe el recorrido de 60 s", () => {
    expect(html).toContain('id="recorrido"');
    expect(html).toContain("Paso 1 de 5");
  });

  it("no promete rescate, tiempos ni ayuda en camino", () => {
    expect(html).not.toMatch(/ayuda en camino|te rescatamos|llegaremos|en \d+ minutos|garantizamos|te garantiz/i);
  });

  it("no inventa cifras, testimonios ni logos", () => {
    const texto = html.replace(/<[^>]*>/g, " ");
    // "AGPL-3.0" es el nombre de la licencia, no una cifra: se excluye ese identificador exacto
    // para no ampliar la lista de números permitidos (que debilitaría esta guarda).
    // Igual con el nombre de la cuenta en la URL del repositorio (comando `git clone`).
    const sinNombreDeLicencia = texto.replaceAll("AGPL-3.0", " ").replaceAll("cdgutierrez6", " ");
    const numeros = (sinNombreDeLicencia.match(/\d+/g) ?? []).filter((n) => !["60", "123", "119", "132", "144", "1", "2", "3", "4", "5"].includes(n));
    // Permitidos: 60 s, el 123, las líneas 119/132/144 que ya cita la FAQ, pasos y "5 casos" del mapa.
    expect(numeros).toEqual([]);
    expect(texto).not.toMatch(/testimonio|nos usan|confían en nosotros|\bclientes\b/i);
    // Solo hay capturas del producto e ilustraciones de IA rotuladas: ni logos de terceros ni fotos reales.
    for (const [img] of html.matchAll(/<img [^>]*>/g)) expect(decodeURIComponent(img)).toMatch(/\/(capturas|portada)\//);
  });

  it("la vitrina no menciona los tiers de Sponsors (viven en /apoyar)", () => {
    expect(html).not.toMatch(/US\$|USD|\$\s?\d/);
  });

  it("sin rojo de marca ni de paleta (el rojo es solo de emergencia)", () => {
    for (const f of ["PortadaVitrina.tsx", "HeroePuente.tsx", "Sumate.tsx", "ComoFunciona.tsx", "ImagenIlustrativa.tsx", "dibujos.tsx", "Participar.tsx", "ResumenDetalle.tsx", "PuenteAlEntrar.tsx", "vitrina.css"]) {
      expect(fuente(f).replace(/\/\*[\s\S]*?\*\/|(?<![:"'])\/\/.*$/gm, ""), f).not.toMatch(/\b(?:bg|text|border|fill|stroke)-(?:red|marca|rose)|-emergencia|#(?:b9|d9|b4|8a)[0-9a-f]{4}/i);
    }
  });
});

describe("ilustraciones hechas con IA", () => {
  const figuras = [...html.matchAll(/<figure[^>]*>[\s\S]*?<\/figure>/g)].map((m) => m[0]).filter((f) => f.includes("/portada/"));

  it("son tres, y CADA una lleva a la vista el rótulo exacto", () => {
    expect(ROTULO_IA).toBe("Imagen ilustrativa creada con IA: así queremos que se use Puente");
    expect(figuras).toHaveLength(3);
    for (const figura of figuras) expect(figura).toMatch(new RegExp(`<figcaption[^>]*>${ROTULO_IA}</figcaption>`));
  });

  it("no hay ninguna imagen de /portada/ fuera de una figura rotulada", () => {
    const sinFiguras = figuras.reduce((resto, f) => resto.replace(f, ""), html);
    expect(sinFiguras).not.toMatch(/<(img|source)[^>]*\/portada\//);
  });

  it("solo la del héroe carga con prioridad; las demás, perezosas y con dimensiones", () => {
    expect(figuras.filter((f) => /fetchpriority="high"/i.test(f))).toHaveLength(1);
    expect(figuras[0]).toContain('loading="eager"');
    for (const f of figuras.slice(1)) expect(f).toContain('loading="lazy"');
    for (const f of figuras) expect(f).toMatch(/width="1600" height="900"/);
  });

  it("las fuentes para teléfono de la foto del héroe no ofrecen las variantes grandes (datos móviles)", () => {
    const fuentes = [...figuras[0]!.matchAll(/<source[^>]*>/g)].map((m) => m[0]);
    const deTelefono = fuentes.filter((f) => f.includes('media="(max-width: 639.98px)"'));
    expect(deTelefono).toHaveLength(2);
    // El navegador toma la PRIMERA fuente que encaja: si las de teléfono no van antes, no sirven.
    expect(fuentes.slice(0, 2)).toEqual(deTelefono);
    for (const f of deTelefono) {
      expect(f).toContain("-800.");
      expect(f).not.toMatch(/-(1200|1600)\./);
    }
  });

  it("cada variante existe, pesa menos de 250 KB y no trae EXIF ni XMP", () => {
    for (const { nombre } of Object.values(ILUSTRACIONES)) {
      for (const ancho of ANCHOS) {
        for (const formato of ["avif", "webp"] as const) {
          const archivo = join(process.cwd(), "public", rutaDeImagen(nombre, ancho, formato));
          expect(existsSync(archivo), archivo).toBe(true);
          expect(statSync(archivo).size, archivo).toBeLessThan(250 * 1024);
          expect(readFileSync(archivo).toString("latin1"), archivo).not.toMatch(/Exif\0|<x:xmpmeta/);
        }
      }
    }
  });
});

describe("HeroePuente", () => {
  const svg = renderToStaticMarkup(createElement(HeroePuente));
  it("es decorativo y ya viene completo en el HTML (sin JS ni animación)", () => {
    expect(svg).toContain('aria-hidden="true"');
    expect(svg.match(/vit-tablon/g)).toHaveLength(9);
    expect(svg).toContain("vit-arco");
  });

  it("la animación solo existe dentro de prefers-reduced-motion: no-preference", () => {
    const css = fuente("vitrina.css");
    const fuera = css.replace(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\n\}\n/, "").replace(/@keyframes[\s\S]*?\n\}\n/g, "");
    expect(fuera).not.toMatch(/animation\s*:/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*animation:/);
  });

  it("cada movimiento dura menos de 300 ms", () => {
    const duraciones = [...fuente("vitrina.css").matchAll(/animation:[^;]*?(\d+)ms/g)].map((m) => Number(m[1]));
    expect(duraciones.length).toBeGreaterThan(0);
    expect(Math.max(...duraciones)).toBeLessThan(300);
  });
});
