import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { RegistroOrganizacion } from "../RegistroOrganizacion";
import { ExpectativaAprobacion } from "../ExpectativaAprobacion";
import { CampoContrasena } from "../CampoContrasena";
import { IndicadorPasos } from "../IndicadorPasos";

const render = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("RegistroOrganizacion (primer render)", () => {
  const html = render(createElement(RegistroOrganizacion, { modoDemo: false }));

  it("empieza en el paso 1 con indicador de progreso", () => {
    expect(html).toContain("Paso 1 de 3: Organización");
    expect(html).toContain('aria-current="step"');
  });

  it("muestra los campos del paso 1 y ninguno de los pasos 2 y 3", () => {
    expect(html).toContain('id="registro-nombre"');
    expect(html).toContain('id="registro-password"');
    expect(html).not.toContain("Categorías de ayuda");
    expect(html).not.toContain("Acuerdo de tratamiento");
  });

  it("no avisa de demo cuando no es demo, y sí cuando lo es", () => {
    expect(html).not.toContain("versión de demostración");
    expect(render(createElement(RegistroOrganizacion, { modoDemo: true }))).toContain("versión de demostración");
  });

  it("en demo avisa DE ENTRADA que el registro no se envía (no al llenar los 3 pasos)", () => {
    const demo = render(createElement(RegistroOrganizacion, { modoDemo: true }));
    expect(demo).toContain("no se envía");
    expect(html).not.toContain("no se envía");
  });

  it("el botón del paso 1 es Continuar y hay salida a /ayudar", () => {
    expect(html).toContain("Continuar");
    expect(html).toContain('href="/ayudar"');
  });
});

describe("ExpectativaAprobacion (do-no-harm)", () => {
  const html = render(createElement(ExpectativaAprobacion));
  it("dice quién aprueba y que no hay plazo garantizado", () => {
    expect(html).toContain("equipo coordinador");
    expect(html).toContain("No hay un plazo");
  });
  it("no promete plazos concretos", () => {
    expect(html).not.toMatch(/\b\d+\s*(horas|días|dias|minutos)\b/i);
    expect(html).not.toMatch(/inmediat|en seguida|pronto/i);
  });
  it("mantiene la salida de emergencia hacia los organismos oficiales", () => {
    expect(html).toContain("Defensa Civil");
  });
});

describe("CampoContrasena", () => {
  const html = render(createElement(CampoContrasena, { valor: "", alCambiar: () => {}, minimo: 8 }));
  it("oculta por defecto y ofrece mostrar, con estado accesible", () => {
    expect(html).toContain('type="password"');
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Mostrar");
  });
  it("no bloquea pegar y deja al gestor de contraseñas proponer una", () => {
    expect(html).not.toMatch(/onPaste|onpaste/i);
    expect(html).toContain('autoComplete="new-password"');
  });
});

describe("IndicadorPasos", () => {
  it("marca completados los pasos anteriores con texto accesible", () => {
    const html = render(createElement(IndicadorPasos, { actual: 3 }));
    expect(html).toContain("Paso 3 de 3: Acuerdo de datos");
    expect(html.match(/\(completado\)/g)).toHaveLength(2);
  });
});
