import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { HiloVictima } from "@/core/relay/contract";

// RelayComposer y ActualizarSeguimiento usan useRouter: en un render de servidor sin app montada no existe.
// La llamada de "Peligro ahora" lee la ruta y ?pais= para ofrecer el número del país elegido.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: () => {} }),
  usePathname: () => "/seguimiento/t",
  useSearchParams: () => new URLSearchParams(),
}));

import { SeguimientoV2 } from "../SeguimientoV2";
import { resumenEstado } from "../resumenEstado";
import { ConmutadorVista } from "../ConmutadorVista";

const hilo = (estado: string): HiloVictima =>
  ({
    sesionId: "s1",
    estado,
    organizacion: "Cruz de ejemplo",
    mensajes: [{ id: "m1", emisor: "ORG", cuerpo: "Hola", creadoEn: new Date("2026-01-01T10:00:00Z") }],
  }) as unknown as HiloVictima;

const pintar = (hilos: HiloVictima[], estadoVerificacion = "SIN_VERIFICAR") =>
  renderToStaticMarkup(
    createElement(SeguimientoV2, {
      token: "t",
      caso: { prioridadNivel: "ALTO", estadoVerificacion },
      hilos,
      ahoraIso: "2026-01-01T10:05:00.000Z",
    }),
  );

describe("SeguimientoV2", () => {
  it("conserva el h1 y la lista 'Estado de tu caso'", () => {
    const html = pintar([]);
    expect(html).toContain("Seguimiento de tu caso");
    expect(html).toContain('aria-label="Estado de tu caso"');
  });
  it("ningún estado dice 'ayuda en camino' ni promete tiempos; sin patrocinio", () => {
    for (const html of [pintar([]), pintar([hilo("ABIERTA")], "VERIFICADO")]) {
      expect(html).not.toMatch(/en camino|rescat|llegar[aá]|patrocin|sponsor|donar|p[aá]nico/i);
      expect(html).toContain("no puede decirte cuándo");
    }
  });
  it("con conversación abierta muestra los tres botones; cerrada, ninguno", () => {
    const abierta = pintar([hilo("ABIERTA")]);
    for (const e of ["Sigo igual", "Ya no necesito ayuda", "Cambió algo"]) expect(abierta).toContain(e);
    expect(pintar([hilo("CERRADA")])).not.toContain("Sigo igual");
  });
  it("deja a mano el 123 con un enlace tel:", () => {
    expect(pintar([])).toContain('href="tel:123"');
  });
});

describe("resumenEstado", () => {
  it("dice el último paso alcanzado, nunca uno futuro", () => {
    expect(resumenEstado({ estadoVerificacion: "PENDIENTE", cantidadHilos: 0 })).toBe("Tu solicitud llegó a Puente.");
    expect(resumenEstado({ estadoVerificacion: "VERIFICADO", cantidadHilos: 0 })).toBe("Un coordinador revisó tu caso.");
    expect(resumenEstado({ estadoVerificacion: "VERIFICADO", cantidadHilos: 1 })).toBe("Una organización tomó tu caso.");
  });
});

describe("ConmutadorVista", () => {
  it("marca como activa solo la vista elegida", () => {
    const html = renderToStaticMarkup(createElement(ConmutadorVista, { vista: "lista", onCambiar: () => {} }));
    expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(html).toMatch(/aria-pressed="true"[^>]*>(<span[^>]*>✓ <\/span>)?Lista/);
  });
});
