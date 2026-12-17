import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { SelectorLugar } from "../SelectorLugar";
import { TEXTO_LUGAR } from "../texto";
import { VALOR_NO_ENCUENTRO, type LugarElegido, type OpcionLugar } from "../tipos";

const opciones = (n: number): OpcionLugar[] =>
  Array.from({ length: n }, (_, i) => ({ codigo: String(1000 + i), nombre: `Lugar ${i}` }));

const pintar = (props: Partial<Parameters<typeof SelectorLugar>[0]> = {}) =>
  renderToStaticMarkup(
    createElement(SelectorLugar, {
      nombre: "municipio",
      etiqueta: "¿En qué municipio estás?",
      opciones: opciones(3),
      valor: null,
      onCambio: () => {},
      ...props,
    }),
  );

describe("SelectorLugar: modo", () => {
  it("con pocas opciones es un <select> nativo con etiqueta asociada", () => {
    const html = pintar();
    expect(html).toContain("<select");
    expect(html).not.toContain('role="combobox"');
    expect(html).toContain('for="municipio"');
    expect(html).toContain('id="municipio"');
    expect(html).toContain("¿En qué municipio estás?");
  });
  it("con más de 50 es un combobox accesible", () => {
    const html = pintar({ opciones: opciones(51) });
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('role="listbox"');
    expect(html).toContain('role="status"');
    expect(html).not.toContain("<select");
  });
});

describe("SelectorLugar: 'No encuentro mi lugar' siempre disponible", () => {
  const casos: [string, Partial<Parameters<typeof SelectorLugar>[0]>][] = [
    ["select con opciones", {}],
    ["select sin opciones", { opciones: [] }],
    ["combobox", { opciones: opciones(300) }],
    ["cargando", { opciones: [], cargando: true }],
    ["fallo de carga", { opciones: [], falloCarga: true }],
  ];
  for (const [nombre, props] of casos) {
    it(nombre, () => expect(pintar(props)).toContain(TEXTO_LUGAR.noEncuentro));
  }
  it("la fila fija usa un valor que no puede ser un código real", () => {
    expect(VALOR_NO_ENCUENTRO).toContain(":");
    expect(pintar()).toContain(`value="${VALOR_NO_ENCUENTRO}"`);
  });
  it("al elegirla aparece una referencia OPCIONAL (nada obligatorio)", () => {
    const valor: LugarElegido = { tipo: "no-encuentro", referencia: "" };
    const html = pintar({ valor });
    expect(html).toContain(TEXTO_LUGAR.referenciaEtiqueta);
    expect(html).not.toContain("required");
    expect(html).not.toContain("(obligatorio)");
    expect(pintar()).not.toContain(TEXTO_LUGAR.referenciaEtiqueta);
  });
});

describe("SelectorLugar: estados", () => {
  it("el fallo de carga ofrece reintentar y se anuncia como alerta", () => {
    const html = pintar({ opciones: [], falloCarga: true, onReintentar: () => {} });
    expect(html).toContain('role="alert"');
    expect(html).toContain(TEXTO_LUGAR.reintentar);
    expect(pintar({ opciones: [], falloCarga: true })).not.toContain(TEXTO_LUGAR.reintentar);
  });
  it("el error se enlaza con aria-describedby y aria-invalid", () => {
    const html = pintar({ error: "Elige tu municipio para seguir." });
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="municipio-error"');
    expect(html).toContain("Elige tu municipio para seguir.");
  });
  it("lo elegido se refleja en el select", () => {
    const html = pintar({ valor: { tipo: "opcion", codigo: "1001", nombre: "Lugar 1" } });
    expect(html).toMatch(/<option value="1001" selected/);
  });
});

describe("SelectorLugar: prefill", () => {
  const sugerencia: OpcionLugar = { codigo: "1001", nombre: "Lugar 1" };
  it("pregunta '¿es ese?' y NO deja nada elegido por su cuenta", () => {
    const html = pintar({ sugerencia });
    expect(html).toContain("Parece que estás cerca de Lugar 1");
    expect(html).toContain(TEXTO_LUGAR.sugerenciaSi);
    expect(html).toContain(TEXTO_LUGAR.sugerenciaOtro);
    expect(html).not.toMatch(/<option value="1001" selected/);
  });
  it("si ya hay un lugar elegido, no insiste con la sugerencia", () => {
    const html = pintar({ sugerencia, valor: { tipo: "opcion", codigo: "1000", nombre: "Lugar 0" } });
    expect(html).not.toContain("Parece que estás cerca");
  });
});

describe("320 px: nada con ancho fijo que desborde", () => {
  const DIR = join(__dirname, "..");
  const fuentes = readdirSync(DIR).filter((f) => /\.tsx$/.test(f));
  it("hay componentes que revisar", () => expect(fuentes.length).toBeGreaterThan(0));
  for (const archivo of fuentes) {
    it(`${archivo}: sin w-[Npx] fijo, sin nowrap y con min-w-0 en los contenedores flex`, () => {
      const src = readFileSync(join(DIR, archivo), "utf8");
      expect(src).not.toMatch(/\bw-\[\d+px\]/);
      expect(src).not.toMatch(/\bmin-w-\[\d+px\]/);
      expect(src).not.toContain("whitespace-nowrap");
    });
  }
  it("los controles ocupan todo el ancho disponible", () => {
    for (const html of [pintar(), pintar({ opciones: opciones(80) })]) {
      expect(html).toMatch(/class="[^"]*\bw-full\b[^"]*\bmin-w-0\b/);
    }
  });
  it("los controles miden >= 44 px de alto (48)", () => {
    expect(pintar()).toContain("min-h-[48px]");
    expect(pintar({ opciones: opciones(80) })).toContain("min-h-[48px]");
  });
});
