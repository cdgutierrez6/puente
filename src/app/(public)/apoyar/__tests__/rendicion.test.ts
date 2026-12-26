import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ApoyoVista } from "../ApoyoVista";
import { HitosApoyo } from "../HitosApoyo";
import { TablaCostos } from "../TablaCostos";
import { formatearUsd, LO_QUE_TU_DINERO_NO_HACE, MONTOS_SPONSORS_USD, URL_SPONSORS, urlNivelSponsors } from "@/content/apoyo";
import { COSTO_ESTIMADO_MENSUAL_CENTAVOS, ETIQUETA_ESTADO, HITOS, LINEAS_DE_COSTO, TEXTOS_RENDICION } from "@/content/apoyo-hitos";

const texto = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ").replace(/\s+/g, " ");
const vista = (extra: Partial<Parameters<typeof ApoyoVista>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(ApoyoVista, { libro: [], metaCostoMensualCentavos: null, precioOrganizacionUsd: null, mesActual: "2026-12", ...extra }),
  );
const nuevo = (extra = {}) =>
  renderToStaticMarkup(createElement(HitosApoyo, { hitos: HITOS })) +
  renderToStaticMarkup(createElement(TablaCostos, { lineas: LINEAS_DE_COSTO, totalCentavos: null, ...extra }));

describe("/apoyar: sección «Qué logra tu apoyo»", () => {
  const html = vista();
  it("muestra título, intro y aviso de honestidad, después del aviso de damnificados", () => {
    expect(html).toContain(TEXTOS_RENDICION.tituloSeccion);
    expect(html).toContain(TEXTOS_RENDICION.avisoHonestidad);
    expect(html.indexOf(TEXTOS_RENDICION.tituloSeccion)).toBeGreaterThan(html.indexOf('role="note"'));
  });
  it("pinta una tarjeta por hito, con estado en texto y evidencia", () => {
    for (const h of HITOS) {
      expect(texto(html)).toContain(h.titulo);
      expect(texto(html)).toContain(ETIQUETA_ESTADO[h.estado].corta);
      for (const e of h.evidencia) expect(texto(html)).toContain(e.etiqueta);
    }
  });
  it("costo null se rotula 'no verificado'; costo con dato se muestra", () => {
    const sinCosto = HITOS.filter((h) => h.costoMensualCentavos === null).length;
    expect(texto(html).split(TEXTOS_RENDICION.costoNoVerificado).length - 1).toBe(sinCosto);
    for (const h of HITOS) if (h.costoMensualCentavos !== null) expect(texto(html)).toContain(formatearUsd(h.costoMensualCentavos));
  });
  it("NEGATIVO: sin hitos no queda ninguna tarjeta", () => {
    expect(renderToStaticMarkup(createElement(HitosApoyo, { hitos: [] }))).not.toContain("<li");
  });
  it("lo nuevo no promete recompensa, factura, deducción, plazos ni 'lista para emergencias'", () => {
    const t = texto(nuevo());
    expect(t).not.toMatch(/recompensa|factura|deduc|lista para emergencias|testimonio/i);
    expect(t).not.toMatch(/\b(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)\b.*(?:entreg|lanz)/i);
    expect(texto(html)).not.toMatch(/recompensa|lista para emergencias/i);
  });
});

describe("/apoyar: costos con fuente", () => {
  it("cada línea muestra su rótulo (precio verificado/Estimado), salvedad, fuente con rel noopener y fecha del dato", () => {
    const out = renderToStaticMarkup(createElement(TablaCostos, { lineas: LINEAS_DE_COSTO, totalCentavos: null }));
    for (const l of LINEAS_DE_COSTO) {
      expect(out).toContain(l.tipo === "verificado" ? TEXTOS_RENDICION.rotuloVerificado : TEXTOS_RENDICION.rotuloEstimado);
      expect(out).toContain(l.fechaVerificacion ?? l.fechaDelDato);
      expect(texto(out)).toContain(`${TEXTOS_RENDICION.salvedadEtiqueta}: ${l.salvedad}`);
      if (l.fechaVerificacion === null) expect(texto(out)).toContain("sin confirmar en la fuente");
      expect(texto(out)).toContain(formatearUsd(l.centavos));
      for (const f of [...l.precioFuentes, ...l.contextoFuentes]) expect(out).toMatch(new RegExp(`href="${f}"[^>]*rel="noopener noreferrer"|rel="noopener noreferrer"[^>]*href="${f}"`));
    }
    expect(out).toContain('target="_blank"');
  });
  it("toda línea 'estimado' aparece rotulada así en la página", () => {
    const out = texto(vista());
    expect(out.split("Estimado").length - 1).toBeGreaterThanOrEqual(LINEAS_DE_COSTO.filter((l) => l.tipo === "estimado").length);
  });
  it("meta publicada: barra, suma y 'costo estimado'; sin publicar: sin barra ni suma", () => {
    const con = vista({ metaCostoMensualCentavos: COSTO_ESTIMADO_MENSUAL_CENTAVOS });
    expect(con).toContain("<meter");
    expect(texto(con)).toContain("costo estimado de infraestructura");
    expect(texto(con)).not.toContain("costo real");
    expect(texto(con)).toContain(TEXTOS_RENDICION.sinIngresos);
    expect(texto(con)).toContain(`Suma estimada: ${formatearUsd(COSTO_ESTIMADO_MENSUAL_CENTAVOS)}`);
    const sin = vista();
    expect(sin).not.toContain("<meter");
    expect(texto(sin)).not.toContain("Suma estimada");
    expect(texto(sin)).toContain("Todavía no publicamos una meta");
  });
});

describe("/apoyar: promesas y jerarquía", () => {
  const html = vista();
  it("no dice que cada destino se desarrolla en los hitos (no hay hito para todos)", () => {
    expect(texto(html)).not.toMatch(/cada uno se desarrolla/i);
    expect(texto(html)).toContain(TEXTOS_RENDICION.destinosIntro);
  });
  it("hay un ancla a «Cómo apoyar» antes de los hitos, que no es otro enlace de dinero", () => {
    expect(html).toContain('href="#titulo-montos"');
    expect(html.indexOf('href="#titulo-montos"')).toBeLessThan(html.indexOf(TEXTOS_RENDICION.tituloHitos));
    expect(html).toContain('id="titulo-montos"');
  });
  it("cada hito va plegado con <details>; solo el primero abierto", () => {
    expect(html.match(/<details[^>]*>/g)?.filter((d) => /\bopen=/.test(d)).length).toBe(1);
    expect(renderToStaticMarkup(createElement(HitosApoyo, { hitos: HITOS })).match(/<details/g)?.length).toBe(HITOS.length);
  });
});

describe("/apoyar: dinero y accesibilidad", () => {
  const html = vista();
  it("sigue habiendo un solo destino de dinero (GitHub Sponsors: acceso arriba, cada monto y «Cómo apoyar») y ningún formulario", () => {
    // Dos botones más un enlace por cada monto; el único parámetro es el nivel real del perfil.
    const enlaces = 2 + MONTOS_SPONSORS_USD.length;
    // Dos botones al perfil y un enlace por monto, cada uno a su nivel.
    expect(html.split(`href="${URL_SPONSORS}"`).length - 1).toBe(2);
    for (const monto of MONTOS_SPONSORS_USD) expect(html).toContain(`href="${urlNivelSponsors(monto)}"`);
    expect(html.indexOf(`href="${URL_SPONSORS}"`)).toBeLessThan(html.indexOf(TEXTOS_RENDICION.tituloHitos));
    expect(html).not.toMatch(/<form|<input|<button|<script/);
    expect(html.match(/github\.com\/sponsors/g)?.length).toBe(enlaces);
  });
  it("las secciones largas van plegadas sin perder contenido", () => {
    expect(html.match(/<summary/g)!.length).toBeGreaterThanOrEqual(7);
    for (const t of ["En qué se usaría el dinero", "Meta y costos", "Libro de fondos", "Si prefieres no dar dinero"]) expect(html).toContain(t);
  });
  it("añade la línea de lo que el dinero no compra, sin quitar las anteriores", () => {
    expect(LO_QUE_TU_DINERO_NO_HACE).toContain("No da acceso a casos ni a datos de personas.");
    expect(LO_QUE_TU_DINERO_NO_HACE.length).toBeGreaterThanOrEqual(5);
    for (const l of LO_QUE_TU_DINERO_NO_HACE) expect(html).toContain(l);
  });
  it("los enlaces nuevos miden al menos 44 px de alto (min-h-11)", () => {
    const enlaces = [...nuevo().matchAll(/<a [^>]*>/g)].map((m) => m[0]);
    expect(enlaces.length).toBeGreaterThan(0);
    for (const a of enlaces) expect(a, a).toContain("min-h-11");
  });
  it("la última actualización sale del libro", () => {
    expect(texto(html)).toContain(TEXTOS_RENDICION.sinMovimientos);
    const libro = [{ fecha: "2026-12-05", tipo: "ingreso" as const, concepto: "x", fuente: "y", montoCentavos: 300, comprobante: "" }];
    expect(texto(vista({ libro }))).toContain("Última actualización: 2026-12-05.");
  });
  it("/sos y /solicitar siguen sin importar ni enlazar el apoyo (cubierto por patrocinio.test.ts)", () => {
    const t = readFileSync(join(process.cwd(), "src/__tests__/diseno/patrocinio.test.ts"), "utf8");
    expect(t).toContain("no enlaza a GitHub Sponsors en ningún href");
    expect(t).toContain("no importa módulos de patrocinio/apoyo");
  });
});
