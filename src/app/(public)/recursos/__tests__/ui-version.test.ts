import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * REGLA #6.0: /recursos con PUENTE_UI=v1 debe ser la página de antes de la Ronda 3. Lo añadido
 * (selector «¿Qué está pasando?» y el ancla #guia-sismo) solo aparece con v2.
 * Excepción deliberada: el aviso de guía sin firma de un experto sale también en v1, por seguridad.
 * Se mockea la bandera: aquí no se prueba el env, sino que la página la respete.
 */
const esUiV2 = vi.fn(() => false);
vi.mock("@/lib/ui-version", () => ({ esUiV2: () => esUiV2() }));

import { AvisoGuiaSinFirma } from "@/components/guias/AvisoGuiaSinFirma";
import RecursosPage from "../page";

const html = () => renderToStaticMarkup(createElement("div", null, RecursosPage()));

describe("/recursos según PUENTE_UI", () => {
  beforeEach(() => esUiV2.mockReset());

  it("v1: sin selector de amenazas, sin enlaces a guías y sin ancla nueva", () => {
    esUiV2.mockReturnValue(false);
    const h = html();
    expect(h).not.toContain("¿Qué está pasando?");
    expect(h).not.toContain('aria-labelledby="que-pasa"');
    expect(h).not.toMatch(/href="\/recursos\/[a-z]/);
    expect(h).not.toContain("guia-sismo");
  });

  it("v1: conserva lo que ya tenía (líneas, entidades y guía de sismo)", () => {
    esUiV2.mockReturnValue(false);
    const h = html();
    expect(h).toContain("Recursos y emergencias");
    expect(h).toContain('href="tel:123"');
    expect(h).toContain("Qué hace cada entidad");
    expect(h).toContain("Guía de seguridad ante un sismo");
  });

  it("v1 y v2: la guía sale con su aviso de que ningún experto la firmó", () => {
    for (const v2 of [false, true]) {
      esUiV2.mockReturnValue(v2);
      expect(html()).toContain(renderToStaticMarkup(createElement(AvisoGuiaSinFirma)));
    }
  });

  it("v2: añade el selector y el ancla, sin quitar nada de lo anterior", () => {
    esUiV2.mockReturnValue(true);
    const h = html();
    expect(h).toContain("¿Qué está pasando?");
    expect(h).toContain('id="guia-sismo"');
    expect(h).toContain("Qué hace cada entidad");
    expect(h).toContain("Guía de seguridad ante un sismo");
  });
});
