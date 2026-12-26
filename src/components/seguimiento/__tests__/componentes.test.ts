import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { LineaEstado } from "../LineaEstado";
import { AvisoSinNotificaciones } from "../AvisoSinNotificaciones";
import { HoraRelativa } from "../HoraRelativa";

describe("componentes de seguimiento", () => {
  it("LineaEstado es una lista ordenada con el estado también en texto, no solo color", () => {
    const html = renderToStaticMarkup(
      createElement(LineaEstado, { estadoVerificacion: "VERIFICADO", cantidadHilos: 0 }),
    );
    expect(html).toContain("<ol");
    expect(html).toContain("Recibido");
    expect(html).toContain("Resuelto");
    expect(html).toContain("Pendiente");
  });

  it("el aviso dice que no hay notificaciones", () => {
    expect(renderToStaticMarkup(createElement(AvisoSinNotificaciones))).toContain(
      "No enviamos notificaciones: vuelve a abrir este enlace",
    );
    // Junto al aviso, la forma de no perder el enlace.
    expect(renderToStaticMarkup(createElement(AvisoSinNotificaciones))).toContain("Copiar el enlace de mi caso");
  });

  it("HoraRelativa usa el reloj del servidor en el primer render y deja la hora absoluta en title", () => {
    const html = renderToStaticMarkup(
      createElement(HoraRelativa, { fechaIso: "2026-12-15T11:55:00.000Z", ahoraIso: "2026-12-15T12:00:00.000Z" }),
    );
    expect(html).toContain("hace 5 min");
    expect(html).toContain('dateTime="2026-12-15T11:55:00.000Z"');
    expect(html).toContain("title=");
  });
});

describe("invariantes del código de seguimiento", () => {
  const leer = (r: string) => readFileSync(new URL(r, import.meta.url), "utf8");
  const archivos = [
    "../../RelayComposer.tsx",
    "../../../app/seguimiento/[token]/page.tsx",
    "../LineaEstado.tsx",
    "../AvisoSinNotificaciones.tsx",
    "../ActualizarSeguimiento.tsx",
  ];

  it.each(archivos)("%s no usa tamaños de texto menores a 12 px", (a) => {
    expect(leer(a)).not.toMatch(/text-\[(\d|1[01])px\]/);
  });

  it("RelayComposer conoce CASO_NO_VERIFICADO y MENSAJE_BLOQUEADO", () => {
    const src = leer("../../RelayComposer.tsx");
    expect(src).toContain("CASO_NO_VERIFICADO:");
    expect(src).toContain("MENSAJE_BLOQUEADO:");
  });

  it("la página conserva noindex y no-referrer", () => {
    const src = leer("../../../app/seguimiento/[token]/page.tsx");
    expect(src).toContain("index: false");
    expect(src).toContain('referrer: "no-referrer"');
  });
});
