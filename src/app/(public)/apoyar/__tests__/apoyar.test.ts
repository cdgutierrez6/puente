import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import AyudarPage from "../../ayudar/page";
import ApoyarPage from "../page";
import { ApoyoVista } from "../ApoyoVista";
import {
  AVISO_NO_ES_DONAR_A_DAMNIFICADOS,
  ENCABEZADO_LIBRO,
  FRASE_AYUDAR_NUNCA_PIDE_DINERO,
  META_COSTO_MENSUAL_CENTAVOS,
  MONTOS_SPONSORS_USD,
  URL_LIBRO_EN_GITHUB,
  URL_REPOSITORIO,
  URL_SPONSORS,
  urlNivelSponsors,
  formatearUsd,
  ingresosDelMes,
  montoACentavos,
  parsearLibro,
  resumirLibro,
  type Movimiento,
} from "@/content/apoyo";
import { encontrarJerga } from "@/content/glosario";
import { HITOS, LINEAS_DE_COSTO, urlDeEvidencia } from "@/content/apoyo-hitos";
import { URL_CONTRIBUIR } from "../contribuir";
import { URL_ISSUES } from "@/content/enlaces-proyecto";

const URLS_DE_RENDICION = [
  ...LINEAS_DE_COSTO.flatMap((l) => [...l.precioFuentes, ...l.contextoFuentes]),
  ...HITOS.flatMap((h) => [...h.costoFuentes, ...h.evidencia.map(urlDeEvidencia)]),
];

const RAIZ = join(__dirname, "../../../../..");
const CSV = readFileSync(join(RAIZ, "data", "fondos.csv"), "utf8");
const html = renderToStaticMarkup(createElement(ApoyarPage));
const texto = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/g, " ");

const FILAS: Movimiento[] = [
  { fecha: "2026-12-01", tipo: "ingreso", concepto: "Ejemplo uno", fuente: "Ejemplo", montoCentavos: 1000, comprobante: "" },
  { fecha: "2026-12-05", tipo: "gasto", concepto: "Ejemplo dos", fuente: "Ejemplo", montoCentavos: 250, comprobante: "recibo-ejemplo" },
];
const vista = (extra: Partial<Parameters<typeof ApoyoVista>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(ApoyoVista, { libro: [], metaCostoMensualCentavos: null, precioOrganizacionUsd: null, mesActual: "2026-12", ...extra }),
  );

describe("/apoyar: solo un enlace externo de dinero, sin formularios ni recursos de terceros", () => {
  it("enlaza a GitHub Sponsors", () => {
    expect(html).toContain(`href="${URL_SPONSORS}"`);
  });
  it("no tiene formulario, campos, iframe, script, imagen, estilos ni fuentes externas", () => {
    for (const etiqueta of ["<form", "<input", "<button", "<iframe", "<script", "<img", "<link", "<embed", "<object"]) {
      expect(html, etiqueta).not.toContain(etiqueta);
    }
    expect(html).not.toMatch(/\ssrc=/);
  });
  it("todo enlace externo es el de Sponsors, el código o el libro, y abre sin dar referencia", () => {
    const externos = [...html.matchAll(/<a [^>]*href="(https?:[^"]+)"[^>]*>/g)];
    // Además de los tres enlaces originales, solo las fuentes y evidencias que salen de los datos.
    const permitidos = new Set([URL_SPONSORS, ...MONTOS_SPONSORS_USD.map(urlNivelSponsors), URL_REPOSITORIO, URL_LIBRO_EN_GITHUB, ...URLS_DE_RENDICION, URL_CONTRIBUIR, URL_ISSUES]);
    expect(externos.length).toBeGreaterThan(0);
    for (const [etiqueta, href] of externos) {
      expect(permitidos.has(href), href).toBe(true);
      expect(etiqueta).toContain('rel="noopener noreferrer"');
    }
  });
  it("NEGATIVO: el detector de formularios sí salta con uno", () => {
    expect(vista().includes("<form")).toBe(false);
    expect("<div><form></form></div>").toContain("<form");
  });
});

describe("/apoyar: montos y aviso", () => {
  it("conserva los montos 3/10/25 USD del perfil de Sponsors", () => {
    expect([...MONTOS_SPONSORS_USD]).toEqual([3, 10, 25]);
    for (const m of [3, 10, 25]) expect(texto(html)).toContain(`${m} USD`);
  });
  it("sin precio de organización no inventa cifra: dice que está por definir", () => {
    expect(texto(html)).toContain("todavía no tiene precio definido");
  });
  it("con precio definido lo muestra", () => {
    expect(texto(vista({ precioOrganizacionUsd: 100 }))).toContain("desde 100 USD");
  });
  it("advierte arriba y siempre que apoyar el software no es donar a damnificados", () => {
    expect(html).toContain(AVISO_NO_ES_DONAR_A_DAMNIFICADOS);
    expect(html.indexOf(AVISO_NO_ES_DONAR_A_DAMNIFICADOS)).toBeLessThan(html.indexOf(URL_SPONSORS));
    expect(html).toContain('role="note"');
  });
  it("no promete rescate, tiempos ni usa jerga de la lista negra", () => {
    expect(encontrarJerga(texto(html))).toEqual([]);
  });
  it("no usa rojo (reservado a la emergencia)", () => {
    expect(html).not.toMatch(/(?:bg|text|border)-red-/);
  });
});

describe("/apoyar: meta solo con costo real", () => {
  it("hoy no hay costo real: no hay meta ni barra", () => {
    expect(META_COSTO_MENSUAL_CENTAVOS).toBeNull();
    expect(html).not.toContain("<meter");
    expect(texto(html)).toContain("Todavía no publicamos una meta");
  });
  it("con costo real muestra la barra con el avance del mes según el libro", () => {
    const out = vista({ libro: FILAS, metaCostoMensualCentavos: 5000 });
    expect(out).toContain("<meter");
    expect(texto(out)).toContain(formatearUsd(5000));
    expect(texto(out)).toContain(formatearUsd(1000));
    expect(out).not.toContain("Todavía no publicamos una meta");
  });
  it("la barra nunca se pasa del máximo", () => {
    expect(vista({ libro: FILAS, metaCostoMensualCentavos: 500 })).toMatch(/value="500"/);
  });
});

describe("libro de fondos: coherencia entre data/fondos.csv y la página", () => {
  const filas = parsearLibro(CSV);

  it("el CSV real es válido y empieza por el encabezado esperado", () => {
    expect(CSV.split(/\r?\n/)[0]).toBe(ENCABEZADO_LIBRO);
  });
  it("cada fila del CSV aparece en la tabla de la página", () => {
    for (const f of filas) {
      expect(texto(html)).toContain(f.concepto);
      expect(texto(html)).toContain(f.fecha);
    }
  });
  it("los totales de la página son los del CSV, sumados aparte campo a campo", () => {
    // Suma independiente del parser de producción: lee la columna 5 del texto crudo.
    let ingresos = 0;
    let gastos = 0;
    for (const linea of CSV.split(/\r?\n/).slice(1).filter(Boolean)) {
      const c = linea.split(",");
      const centavos = Math.round(Number(c[4]) * 100);
      if (c[1] === "ingreso") ingresos += centavos;
      else gastos += centavos;
    }
    const bloque = texto(html.slice(html.indexOf('data-testid="totales-libro"')));
    expect(bloque).toContain(formatearUsd(ingresos));
    expect(bloque).toContain(formatearUsd(gastos));
    expect(bloque).toContain(formatearUsd(ingresos - gastos));
  });
  it("NEGATIVO: si la página mostrara otros totales, la comparación lo detecta", () => {
    const out = vista({ libro: FILAS });
    const bloque = texto(out.slice(out.indexOf('data-testid="totales-libro"')));
    expect(bloque).toContain(formatearUsd(1000));
    expect(bloque).toContain(formatearUsd(750));
    expect(bloque).not.toContain(formatearUsd(1234));
  });
  it("libro vacío se rotula 'Aún sin movimientos', sin tabla", () => {
    expect(vista()).toContain("Aún sin movimientos");
    expect(vista()).not.toContain("<table");
  });
  it("libro con filas muestra la tabla y los signos", () => {
    const out = vista({ libro: FILAS });
    expect(out).toContain("<table");
    expect(texto(out)).toContain("+10,00 USD");
    expect(texto(out)).toContain("−2,50 USD");
  });
});

describe("parser y sumas del libro", () => {
  it("convierte montos a centavos sin errores de coma flotante", () => {
    expect(montoACentavos("0.1")).toBe(10);
    expect(montoACentavos("12.5")).toBe(1250);
    expect(montoACentavos("3")).toBe(300);
    expect(() => montoACentavos("1,5")).toThrow();
    expect(() => montoACentavos("-4")).toThrow();
  });
  it("suma 0.10 + 0.20 exactamente", () => {
    const csv = `${ENCABEZADO_LIBRO}\n2026-01-01,ingreso,A,S,0.10,\n2026-01-02,ingreso,B,S,0.20,\n`;
    expect(resumirLibro(parsearLibro(csv)).ingresosCentavos).toBe(30);
  });
  it("rechaza filas mal formadas", () => {
    const mal = (fila: string) => () => parsearLibro(`${ENCABEZADO_LIBRO}\n${fila}\n`);
    expect(mal("2026-01-01,ingreso,A,S,1.00")).toThrow(/6 columnas/);
    expect(mal("01/01/2026,ingreso,A,S,1.00,")).toThrow(/fecha/);
    expect(mal("2026-01-01,regalo,A,S,1.00,")).toThrow(/tipo/);
    expect(mal("2026-01-01,gasto,A,S,1.00,")).toThrow(/comprobante/);
    expect(() => parsearLibro("otra,cosa\n")).toThrow(/empezar/);
  });
  it("saldo = ingresos - gastos e ingresos del mes filtra por mes", () => {
    expect(resumirLibro(FILAS).saldoCentavos).toBe(750);
    expect(ingresosDelMes(FILAS, "2026-12")).toBe(1000);
    expect(ingresosDelMes(FILAS, "2026-11")).toBe(0);
  });
  it("formatea en es-CO", () => {
    expect(formatearUsd(123456)).toBe("1.234,56 USD");
  });
});

describe("/ayudar: reconciliación de la frase", () => {
  const ayudar = renderToStaticMarkup(createElement(AyudarPage));
  it("acota la promesa a personas afectadas y voluntarias y remite a /apoyar", () => {
    expect(ayudar).toContain(FRASE_AYUDAR_NUNCA_PIDE_DINERO);
    expect(ayudar).toContain("si eres una persona afectada o una voluntaria");
    expect(ayudar).toContain('href="/apoyar"');
  });
  it("conserva el aviso original contra estafas", () => {
    expect(ayudar).toContain("Puente nunca te pedirá dinero ni datos de pago");
    expect(ayudar).toContain("Desconfía de quien cobre");
  });
  it("no enlaza a GitHub Sponsors desde /ayudar (el dinero se pide solo en /apoyar)", () => {
    expect(ayudar).not.toMatch(/github\.com\/sponsors/);
  });
});
