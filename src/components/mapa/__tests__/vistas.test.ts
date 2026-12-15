import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ErrorZonas, AvisoTilesFallidos, CargandoZonas, SinZonas } from "../EstadosMapa";
import { LeyendaMapa } from "../LeyendaMapa";
import { ListaZonas } from "../ListaZonas";
import { UMBRAL_K_ANONIMATO, type ZonaMapa } from "../zonas";

const z = (nombre: string, total: number, criticos = 0, desactualizados = 0): ZonaMapa => ({
  codMpio: nombre,
  nombre,
  lat: 4,
  lng: -74,
  total,
  criticos,
  desactualizados,
});
const html = (el: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(el);

describe("ListaZonas (equivalente accesible del mapa)", () => {
  const out = html(createElement(ListaZonas, { zonas: [z("Tranquila", 5), z("Urgente", 9, 3, 1), z("Media", 12)] }));

  it("es una tabla con caption, encabezados de columna y de fila", () => {
    expect(out).toContain("<table");
    expect(out).toContain("<caption");
    expect(out).toContain('scope="col"');
    expect(out).toContain('scope="row"');
  });

  it("lista las zonas por criticidad: crítica, alta, activa", () => {
    const pos = (s: string) => out.indexOf(s);
    expect(pos("Urgente")).toBeLessThan(pos("Media"));
    expect(pos("Media")).toBeLessThan(pos("Tranquila"));
  });

  it("dice el nivel con texto, no solo con color", () => {
    for (const texto of ["Crítica", "Alta demanda", "Activa"]) expect(out).toContain(texto);
  });

  it("la región desplazable es alcanzable con teclado", () => {
    expect(out).toMatch(/tabindex="0"[^>]*role="region"|role="region"[^>]*tabindex="0"/);
  });

  it("escapa nombres con HTML (sin XSS en la lista)", () => {
    const peligro = html(createElement(ListaZonas, { zonas: [z("<img src=x onerror=alert(1)>", 5)] }));
    expect(peligro).not.toContain("<img");
    expect(peligro).toContain("&lt;img");
  });
});

describe("LeyendaMapa", () => {
  const out = html(createElement(LeyendaMapa));
  it("explica los tres niveles con su regla en texto", () => {
    for (const texto of ["Crítica", "Alta demanda", "Activa", "al menos una solicitud crítica"]) {
      expect(out).toContain(texto);
    }
  });
  it("declara el piso de k-anonimato con el valor real", () => {
    expect(out).toContain(`al menos ${UMBRAL_K_ANONIMATO} solicitudes`);
  });
});

describe("estados", () => {
  it("el estado vacío explica el piso k sin prometer datos y remite al 123", () => {
    const out = html(createElement(SinZonas));
    expect(out).toContain(`al menos ${UMBRAL_K_ANONIMATO} solicitudes`);
    expect(out).toContain("123");
  });

  it("el error se anuncia (role=alert) y ofrece reintento con área táctil de 44 px", () => {
    const out = html(createElement(ErrorZonas, { onReintentar: () => {} }));
    expect(out).toContain('role="alert"');
    expect(out).toContain("Reintentar");
    expect(out).toContain("min-h-11");
  });

  it("el fallo de tiles es un aviso no bloqueante que apunta a la lista", () => {
    const out = html(createElement(AvisoTilesFallidos));
    expect(out).toContain('role="status"');
    expect(out).toContain("lista");
  });

  it("la carga reserva el alto del lienzo en dvh y se anuncia una sola vez", () => {
    const out = html(createElement(CargandoZonas));
    expect(out).toContain("65dvh");
    expect(out).toContain('role="status"');
  });
});
