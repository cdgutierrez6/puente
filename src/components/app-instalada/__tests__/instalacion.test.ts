import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi, afterEach } from "vitest";
import { BloqueApp } from "../BloqueApp";
import { esIos } from "../instalacion";
import { guardarPaisRecordado, leerPaisRecordado, paisConocido } from "../pais-recordado";
import { BOTON_INSTALAR, TEXTO_QUE_HACE_SIN_CONEXION } from "../textos";

afterEach(() => vi.unstubAllGlobals());

describe("instalar", () => {
  it("reconoce iPhone y iPad (que se presenta como Mac táctil), no un Mac ni Android", () => {
    expect(esIos("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)", 5)).toBe(true);
    expect(esIos("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5)).toBe(true);
    expect(esIos("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 0)).toBe(false);
    expect(esIos("Mozilla/5.0 (Linux; Android 14)", 5)).toBe(false);
  });

  it("desde el servidor no pinta el botón (no se sabe si se puede instalar)", () => {
    const html = renderToStaticMarkup(createElement(BloqueApp));
    expect(html).not.toContain(BOTON_INSTALAR);
    expect(html).toContain(TEXTO_QUE_HACE_SIN_CONEXION.slice(0, 40));
  });
});

describe("país recordado", () => {
  it("sin nada guardado no hay país: no se asume Colombia", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => null } });
    expect(leerPaisRecordado()).toBeNull();
    expect(paisConocido(null, null)).toBeNull();
  });

  it("la dirección manda sobre lo guardado y un valor ilegible cae a XX", () => {
    expect(paisConocido("mx", "PE")).toBe("MX");
    expect(paisConocido("<x>", "PE")).toBe("XX");
    expect(paisConocido(null, "PE")).toBe("PE");
  });

  it("si el teléfono no deja guardar, lo dice", () => {
    vi.stubGlobal("window", {
      localStorage: {
        setItem: () => {
          throw new Error("bloqueado");
        },
      },
    });
    expect(guardarPaisRecordado("MX")).toBe(false);
  });
});
