import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import AyudarPage from "../page";

describe("/ayudar conserva sus avisos de seguridad", () => {
  const html = renderToStaticMarkup(createElement(AyudarPage));

  it("aviso anti-estafa: Puente nunca pide dinero ni datos de pago", () => {
    expect(html).toContain("Puente nunca te pedirá dinero ni datos de pago");
  });
  it("derivación de familiares a Cruz Roja 132 e ICBF 141, sin listas ni fotos", () => {
    expect(html).toContain("132");
    expect(html).toContain("141");
    expect(html).toContain("nunca");
  });
  it("advierte no ir a zonas de colapso por cuenta propia", () => {
    expect(html).toContain("No te presentes por tu cuenta");
  });
  it("enlaza al registro y no promete plazo de aprobación", () => {
    expect(html).toContain('href="/ayudar/registro"');
    expect(html).toContain("no podemos garantizar un plazo");
  });
});
