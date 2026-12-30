import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FLAGS_VULNERABILIDAD_VACIAS, CATEGORIAS_NECESIDAD } from "../../../core/domain/enums";
import { ConfirmacionDemo } from "../ConfirmacionDemo";
import { TEXTO_NO_REGISTRADA } from "../../../content/solicitud-no-registrada";
import { FueraDeColombia } from "../FueraDeColombia";
import { PasoNecesidad } from "../PasoNecesidad";
import { PasoPersonas } from "../PasoPersonas";
import { PasoRevision } from "../PasoRevision";
import { WizardSolicitud } from "../WizardSolicitud";
import { HREF_FORMULARIO_ESCRITO } from "../formulario";
import { RESPUESTAS_INICIALES, type Respuestas } from "../respuestas";

const noop = () => {};
const pintar = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("asistente: primera pantalla", () => {
  const html = pintar(createElement(WizardSolicitud, { modoDemo: false }));
  it("muestra 'Paso 1 de 5', el título y el enlace a escribir en vez de elegir", () => {
    expect(html).toContain("Paso 1 de 5");
    expect(html).toContain("Pedir ayuda");
    expect(html).toContain("¿Dónde estás?");
    expect(html).toContain(`href="${HREF_FORMULARIO_ESCRITO}"`);
    expect(html).toContain("Escribir en vez de elegir");
  });
  it("Colombia viene elegida y el país es una lista, no un campo de texto", () => {
    expect(html).toMatch(/<select[^>]*id="pais"/);
    expect(html).toContain("Colombia");
  });
  it("no hay patrocinio ni 'pánico' en pantalla", () => {
    expect(html).not.toMatch(/patrocin|sponsor|donar|p[aá]nico/i);
  });
  it("en demo el contador cuenta 4 pasos (no se pide ubicación ni teléfono)", () => {
    expect(pintar(createElement(WizardSolicitud, { modoDemo: true }))).toContain("Paso 1 de 4");
  });
  it("con ?pais=MX el asistente arranca con México (el shell y el asistente dicen lo mismo al recargar)", () => {
    const mx = pintar(createElement(WizardSolicitud, { modoDemo: false, paisInicial: "MX" }));
    expect(mx).toContain("112");
    expect(mx).not.toMatch(/Siguiente/);
  });
  it("sin datos reales avisa que nadie va a responder", () => {
    const html = pintar(createElement(WizardSolicitud, { modoDemo: true }));
    expect(html).toContain("Proyecto completo, sin datos reales");
    expect(html).toContain("nadie va a responder");
  });
});

describe("INVARIANTE 4: fuera de Colombia", () => {
  const html = pintar(createElement(FueraDeColombia, { pais: { tipo: "opcion", codigo: "VE", nombre: "Venezuela" } }));
  it("el teléfono de emergencia va ANTES del texto que explica", () => {
    expect(html.indexOf("tel:")).toBeGreaterThan(-1);
    expect(html.indexOf("tel:")).toBeLessThan(html.indexOf(TEXTO_NO_REGISTRADA));
  });
  it("dice que la solicitud NO fue registrada y no ofrece enviar nada", () => {
    expect(html).toContain(TEXTO_NO_REGISTRADA);
    expect(html).not.toContain("<form");
    expect(html).not.toMatch(/Enviar solicitud/);
    expect(html).toContain('href="/recursos"');
  });
  it("sin dato fiable del país ofrece 112 y 911, nunca el 123 de Colombia", () => {
    expect(html).toContain("tel:112");
    expect(html).toContain("tel:911");
    expect(html).not.toContain("tel:123");
  });
  it("'No encuentro mi lugar' en el país también cae aquí", () => {
    const sinPais = pintar(createElement(FueraDeColombia, { pais: { tipo: "no-encuentro", referencia: "" } }));
    expect(sinPais).toContain(TEXTO_NO_REGISTRADA);
  });
});

describe("fichas", () => {
  it("paso 2: una ficha por categoría, todas sin marcar al empezar", () => {
    const html = pintar(createElement(PasoNecesidad, { r: RESPUESTAS_INICIALES, cambiar: noop, error: null, enfocar: false }));
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(CATEGORIAS_NECESIDAD.length);
    expect(html).not.toContain("tel:123");
  });
  it("rescate marcado muestra el 123 primero y no promete llegada", () => {
    const r: Respuestas = { ...RESPUESTAS_INICIALES, categorias: ["RESCATE_BUSQUEDA"] };
    const html = pintar(createElement(PasoNecesidad, { r, cambiar: noop, error: null, enfocar: false }));
    expect(html).toContain("tel:123");
    expect(html).not.toMatch(/en camino|llegar/i);
  });
  it("paso 3: contador con nombres accesibles y 6 fichas de vulnerabilidad", () => {
    const html = pintar(createElement(PasoPersonas, { r: RESPUESTAS_INICIALES, cambiar: noop, enfocar: false }));
    expect(html).toContain('aria-label="Una persona más"');
    expect(html).toContain('aria-label="Una persona menos"');
    expect(html.match(/aria-pressed=/g)).toHaveLength(Object.keys(FLAGS_VULNERABILIDAD_VACIAS).length);
  });
});

describe("revisión y demo", () => {
  const r: Respuestas = {
    ...RESPUESTAS_INICIALES,
    departamento: { tipo: "opcion", codigo: "05", nombre: "Antioquia" },
    municipio: { tipo: "opcion", codigo: "05001", nombre: "Medellín" },
    categorias: ["AGUA_POTABLE"],
    telefono: "3001234567",
  };
  it("con datos reales pide el consentimiento y muestra el teléfono", () => {
    const html = pintar(createElement(PasoRevision, { r, cambiar: noop, ubicacion: null, modoDemo: false, error: null, enfocar: false }));
    expect(html).toContain('id="consentimiento"');
    expect(html).toContain("3001234567");
    expect(html).toContain("Medellín, Antioquia");
  });
  it("sin datos reales pide confirmar que son ficticios y NO muestra el teléfono ni 'alguien lo revisará'", () => {
    const html = pintar(createElement(PasoRevision, { r, cambiar: noop, ubicacion: null, modoDemo: true, error: null, enfocar: false }));
    expect(html).toContain("datos ficticios y que nadie va a responder");
    expect(html).not.toContain("coordinador humano");
    expect(html).not.toContain("3001234567");
  });
  it("la pantalla final de demo dice que no se guardó nada y deja el 123", () => {
    const html = pintar(createElement(ConfirmacionDemo, { onReiniciar: noop }));
    expect(html).toContain("No se guardó nada");
    expect(html).toContain("tel:123");
  });
});

describe("invariantes del código fuente", () => {
  const dir = join(__dirname, "..");
  const fuentes = readdirSync(dir)
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .map((f) => [f, readFileSync(join(dir, f), "utf8")] as const);

  it("solo enviar.ts habla con la red (un solo punto de salida que probar)", () => {
    for (const [f, src] of fuentes) {
      if (f === "enviar.ts") continue;
      expect(src, f).not.toMatch(/\bfetch\(/);
    }
  });
  it("no hay borrador ni otro almacenamiento del navegador: nada queda en un teléfono compartido", () => {
    for (const [f, src] of fuentes) {
      expect(src, f).not.toMatch(/sessionStorage|document\.cookie|guardarBorrador/);
    }
  });
  it("INVARIANTE 7: el rojo de emergencia solo sale de AvisoPeligro", () => {
    for (const [f, src] of fuentes) {
      if (f === "AvisoPeligro.tsx") continue;
      expect(src, f).not.toMatch(/variante="emergencia"|--color-emergencia|red-\d{3}/);
    }
  });
});
