import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup as render } from "react-dom/server";
import { describe, it, expect } from "vitest";
import {
  ALTO_POR_TAMANO,
  Aviso,
  BarraPasos,
  Boton,
  Campo,
  DATOS_AVISO,
  FICHA_MIN_ALTO_PX,
  FICHA_MIN_ANCHO_PX,
  Ficha,
  ICONOS,
  Icono,
  NOMBRES_ICONO,
  Paso,
  TACTIL_MINIMO_PX,
  textoPaso,
  clasesBoton,
} from "@/components/ui";

// createElement exige `children` dentro de las props; aqui se pasan como 3.er argumento, como en JSX.
const h = (c: ComponentType<never>, props?: object | null, ...hijos: ReactNode[]) =>
  createElement(c as ComponentType<object>, props, ...hijos);

describe("iconos", () => {
  it("expone los 24 iconos del informe 10 (6.4)", () => {
    expect(NOMBRES_ICONO).toHaveLength(24);
    for (const n of ["telefono", "sos", "agua", "comida", "salud", "refugio", "rescate", "higiene", "mensaje", "mapa", "pin",
      "ubicacion", "personas", "nino", "mayor", "embarazada", "herido", "candado", "escudo", "corazon", "github", "codigo",
      "check", "advertencia"]) expect(NOMBRES_ICONO).toContain(n);
  });

  it("todo icono tiene geometria y se pinta con currentColor", () => {
    for (const nombre of NOMBRES_ICONO) {
      expect(ICONOS[nombre].length).toBeGreaterThan(0);
      const svg = render(h(Icono, { nombre }));
      expect(svg).toContain('stroke="currentColor"');
      expect(svg).toContain('viewBox="0 0 24 24"');
    }
  });

  it("sin titulo es decorativo; con titulo tiene nombre accesible", () => {
    expect(render(h(Icono, { nombre: "agua" }))).toContain('aria-hidden="true"');
    const solo = render(h(Icono, { nombre: "telefono", titulo: "Llamar al 123" }));
    expect(solo).toContain('role="img"');
    expect(solo).toContain('aria-label="Llamar al 123"');
    expect(solo).not.toContain("aria-hidden");
  });
});

describe("objetivos tactiles", () => {
  it("todo tamano de control mide >= 44 px y la clase sale de la misma tabla", () => {
    for (const [tamano, px] of Object.entries(ALTO_POR_TAMANO)) {
      expect(px).toBeGreaterThanOrEqual(TACTIL_MINIMO_PX);
      expect(clasesBoton("primario", tamano as keyof typeof ALTO_POR_TAMANO, false)).toContain(`min-h-[${px}px]`);
    }
  });

  it("la ficha mide al menos 96x88", () => {
    expect(FICHA_MIN_ANCHO_PX).toBeGreaterThanOrEqual(96);
    expect(FICHA_MIN_ALTO_PX).toBeGreaterThanOrEqual(88);
    const out = render(h(Ficha, { icono: "agua", etiqueta: "Agua", marcada: false }));
    expect(out).toContain(`min-h-[${FICHA_MIN_ALTO_PX}px]`);
  });

  it("el campo usa el alto normal (>= 44 px)", () => {
    expect(render(h(Campo, { nombre: "n", etiqueta: "Nombre" }))).toContain("min-h-[48px]");
  });
});

describe("Boton", () => {
  it("es button type=button por defecto y no envia formularios por accidente", () => {
    const out = render(h(Boton, null, "Pedir ayuda"));
    expect(out).toContain('type="button"');
    expect(out).toContain("Pedir ayuda");
  });

  it("cargando deshabilita y anuncia aria-busy", () => {
    const out = render(h(Boton, { cargando: true }, "Enviando"));
    expect(out).toContain("disabled");
    expect(out).toContain('aria-busy="true"');
  });

  it("con href es un enlace real, tambien para tel:", () => {
    const out = render(h(Boton, { href: "tel:123", variante: "emergencia", icono: "telefono" }, "Llamar al 123"));
    expect(out).toMatch(/^<a /);
    expect(out).toContain('href="tel:123"');
    expect(out).toContain("Llamar al 123");
  });

  it("el icono del boton es decorativo: el nombre accesible es el texto", () => {
    const out = render(h(Boton, { icono: "sos" }, "SOS"));
    expect(out).toContain('aria-hidden="true"');
  });
});

describe("Ficha", () => {
  it("refleja el estado en aria-pressed y muestra check cuando esta marcada", () => {
    const off = render(h(Ficha, { icono: "agua", etiqueta: "Agua", marcada: false }));
    const on = render(h(Ficha, { icono: "agua", etiqueta: "Agua", marcada: true }));
    expect(off).toContain('aria-pressed="false"');
    expect(on).toContain('aria-pressed="true"');
    expect(on.match(/<svg/g)).toHaveLength(2); // icono + check
    expect(off.match(/<svg/g)).toHaveLength(1);
  });
});

describe("Paso y BarraPasos", () => {
  it("textoPaso acota fuera de rango", () => {
    expect(textoPaso(2, 6)).toBe("Paso 2 de 6");
    expect(textoPaso(9, 6)).toBe("Paso 6 de 6");
    expect(textoPaso(0, 6)).toBe("Paso 1 de 6");
    expect(textoPaso(1, 0)).toBe("Paso 1 de 1");
  });

  it("la barra anuncia el texto con aria-live y marca los pasos hechos", () => {
    const out = render(h(BarraPasos, { actual: 2, total: 4 }));
    expect(out).toContain('aria-live="polite"');
    expect(out).toContain("Paso 2 de 4");
    expect(out.match(/data-hecho="true"/g)).toHaveLength(2);
    expect(out.match(/data-hecho="false"/g)).toHaveLength(2);
  });

  it("el titulo del paso es un h2 enfocable por codigo", () => {
    const out = render(h(Paso, { titulo: "Donde estas" }, "contenido"));
    expect(out).toMatch(/<h2[^>]*tabindex="-1"[^>]*>Donde estas<\/h2>/);
  });
});

describe("Campo", () => {
  it("asocia etiqueta, ayuda y error", () => {
    const out = render(h(Campo, { nombre: "tel", etiqueta: "Telefono", ayuda: "Con indicativo", error: "Falta un digito", required: true }));
    expect(out).toContain('for="tel"');
    expect(out).toContain('id="tel"');
    expect(out).toContain('aria-describedby="tel-ayuda tel-error"');
    expect(out).toContain('aria-invalid="true"');
    expect(out).toContain('role="alert"');
    expect(out).toContain("(obligatorio)");
  });

  it("sin error no marca invalido ni crea alerta", () => {
    const out = render(h(Campo, { nombre: "n", etiqueta: "Nombre" }));
    expect(out).not.toContain("aria-invalid");
    expect(out).not.toContain("role=\"alert\"");
    expect(out).not.toContain("aria-describedby");
  });
});

describe("Aviso", () => {
  it("cada variante lleva icono y palabra, no solo color", () => {
    for (const [v, d] of Object.entries(DATOS_AVISO)) {
      const out = render(h(Aviso, { variante: v as keyof typeof DATOS_AVISO }, "texto"));
      expect(out).toContain("<svg");
      expect(out).toContain(d.palabra);
    }
  });

  it("solo error y emergencia interrumpen con role=alert", () => {
    expect(render(h(Aviso, { variante: "error" }, "x"))).toContain('role="alert"');
    expect(render(h(Aviso, { variante: "emergencia" }, "x"))).toContain('role="alert"');
    expect(render(h(Aviso, { variante: "info" }, "x"))).not.toContain("role=");
  });
});

describe("regla: sin emojis como icono en src/components/ui", () => {
  it("ningun archivo de ui/ contiene emojis (informe 10, H4)", () => {
    const dir = join(process.cwd(), "src/components/ui");
    const emoji = /\p{Extended_Pictographic}/u;
    for (const f of readdirSync(dir).filter((x) => /\.(tsx?|ts)$/.test(x))) {
      expect(emoji.test(readFileSync(join(dir, f), "utf8")), f).toBe(false);
    }
  });
});
