import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EstadoUbicacion } from "@/lib/geoloc";
import { TEXTO_ENLACE_SALE_DE_PUENTE } from "../textos";

/**
 * Render real de CompartirUbicacion con la ubicación simulada: lo que se prueba es lo que la
 * persona VE, no el código fuente. (Sin jsdom: renderToStaticMarkup basta porque el componente
 * no necesita efectos para pintar cada fase.)
 */
const estadoActual = vi.hoisted(() => ({ valor: { fase: "inactiva" } as EstadoUbicacion }));

vi.mock("@/lib/geoloc", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/geoloc")>()),
  useUbicacion: () => ({ estado: estadoActual.valor, solicitar: () => {} }),
}));

import {
  CompartirUbicacion,
  RADIO_MAXIMO_PARA_10_DIGITOS_M,
  TEXTO_CODIGO_APROXIMADO,
  TEXTO_CODIGO_MUY_APROXIMADO,
  TEXTO_SIN_CODIGO_POR_IMPRECISION,
  plusCodeSegunPrecision,
} from "../CompartirUbicacion";

const politica = { mostrarPin: true, mostrarRadio: true, pedirConfirmacion: false, caerASelects: false };
const lista = (radioM: number, nivel: "precisa" | "aproximada"): EstadoUbicacion => ({
  fase: "lista",
  resultado: { ok: true, nivel, coordenadas: { latitud: 4.711, longitud: -74.0721 }, radioM, politica },
});
const html = () => renderToStaticMarkup(createElement(CompartirUbicacion, { numeroEmergencia: "123" }));
const texto = (h: string) => h.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

beforeEach(() => {
  estadoActual.valor = { fase: "inactiva" };
});

describe("aviso 'el mensaje sale de Puente'", () => {
  it.each([
    ["inactiva", { fase: "inactiva" } as EstadoUbicacion],
    ["con ubicación precisa", lista(10, "precisa")],
    ["con ubicación aproximada", lista(200, "aproximada")],
  ])("se muestra en la fase %s, junto a los botones de compartir", (_nombre, estado) => {
    estadoActual.valor = estado;
    const salida = html();
    const t = texto(salida);
    expect(t).toContain(TEXTO_ENLACE_SALE_DE_PUENTE);
    // Va ANTES de los botones que envían: se lee antes de decidir enviar.
    expect(salida.indexOf("Al enviar el mensaje, sale de Puente")).toBeLessThan(salida.indexOf("Enviar por mensaje de texto"));
  });

  it("no hay patrocinio ni promesas de rescate en el flujo de compartir", () => {
    estadoActual.valor = lista(10, "precisa");
    expect(texto(html())).not.toMatch(/sponsor|dona|apoy(a|ar) a puente|ayuda en camino|te rescat/i);
  });
});

describe("Plus Code según la precisión de la lectura", () => {
  const completo = "8FVC9G8F+6X";

  it("precisión buena: 10 dígitos y sin aviso extra", () => {
    expect(plusCodeSegunPrecision(completo, RADIO_MAXIMO_PARA_10_DIGITOS_M)).toEqual({ codigo: completo, aviso: null });
  });

  it("un metro por encima del límite: 8 dígitos y aviso explícito de que es aproximado", () => {
    expect(plusCodeSegunPrecision(completo, RADIO_MAXIMO_PARA_10_DIGITOS_M + 1)).toEqual({
      codigo: "8FVC9G8F+",
      aviso: TEXTO_CODIGO_APROXIMADO,
    });
  });

  it("radio de 1500 m: 6 dígitos y aviso de ~5 km, nunca el de 275 m", () => {
    const r = plusCodeSegunPrecision(completo, 1500);
    expect(r).toEqual({ codigo: "8FVC9G00+", aviso: TEXTO_CODIGO_MUY_APROXIMADO });
    expect(r.aviso).not.toContain("275");
  });

  it("radio de 275 m exacto sigue en 8 dígitos; 276 m pasa a 6", () => {
    expect(plusCodeSegunPrecision(completo, 275).codigo).toBe("8FVC9G8F+");
    expect(plusCodeSegunPrecision(completo, 276).codigo).toBe("8FVC9G00+");
  });

  it("radio de 8000 m: no se da código y se dice por qué", () => {
    expect(plusCodeSegunPrecision(completo, 8000)).toEqual({ codigo: null, aviso: TEXTO_SIN_CODIGO_POR_IMPRECISION });
  });

  it("en pantalla: radio 3000 m no afirma 275 m y el mensaje no lleva los dígitos finos", () => {
    estadoActual.valor = lista(3000, "aproximada");
    const salida = html();
    expect(texto(salida)).toContain(TEXTO_CODIGO_MUY_APROXIMADO);
    expect(texto(salida)).not.toContain("275 metros");
  });

  it("en pantalla: lectura aproximada muestra 8 dígitos y el aviso, y el mensaje no lleva los 2 dígitos finos", () => {
    estadoActual.valor = lista(200, "aproximada");
    const salida = html();
    const t = texto(salida);
    expect(t).toContain(TEXTO_CODIGO_APROXIMADO);
    expect(salida).not.toMatch(/translate="no"[^>]*>[^<]*\+[23456789CFGHJMPQRVWX]{2}</);
    expect(decodeURIComponent(salida.match(/sms:\?&amp;body=([^"]+)"/)![1])).not.toMatch(/\+[23456789CFGHJMPQRVWX]{2}\b/);
  });

  it("en pantalla: lectura buena muestra los 10 dígitos y no el aviso de código aproximado", () => {
    estadoActual.valor = lista(10, "precisa");
    const salida = html();
    expect(salida).toMatch(/translate="no"[^>]*>[^<]*\+[23456789CFGHJMPQRVWX]{2}</);
    expect(texto(salida)).not.toContain(TEXTO_CODIGO_APROXIMADO);
  });
});
