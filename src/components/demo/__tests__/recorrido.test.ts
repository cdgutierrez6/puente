import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import { TOKEN_SEGUIMIENTO_DEMO } from "@/core/demo/constantes";

// La server action arrastra next-auth y la BD: aquí solo importa que exista.
vi.mock("@/app/(auth)/ingresar/demo-acciones", () => ({ entrarComoDemo: vi.fn() }));

import { RecorridoDemo } from "../RecorridoDemo";
import { enlaceDePaso, hashDePaso, indiceDePaso } from "../estado";
import { pasosRecorrido } from "../pasos";

describe("pasosRecorrido", () => {
  it("en demo son 5 pasos, con la entrada de ejemplo en el 3.º", () => {
    const pasos = pasosRecorrido({ entradaDemoDisponible: true });
    expect(pasos.map((p) => p.clave)).toEqual(["pedir", "mapa", "entrar", "tomar", "seguimiento"]);
  });

  it("sin entrada de ejemplo el paso 3 desaparece (no queda un botón que no puede funcionar)", () => {
    const pasos = pasosRecorrido({ entradaDemoDisponible: false });
    expect(pasos).toHaveLength(4);
    expect(pasos.map((p) => p.clave)).not.toContain("entrar");
  });

  it("el último paso abre el seguimiento del caso de ejemplo", () => {
    const pasos = pasosRecorrido({ entradaDemoDisponible: true });
    expect(pasos.at(-1)?.href).toBe(`/seguimiento/${TOKEN_SEGUIMIENTO_DEMO}`);
  });

  it("usa 'Tomar caso' del glosario y no 'Reclamar'", () => {
    const texto = pasosRecorrido({ entradaDemoDisponible: true }).map((p) => `${p.titulo} ${p.descripcion}`).join(" ");
    expect(texto).toContain("Tomar caso");
    expect(texto).not.toMatch(/reclam/i);
  });
});

describe("estado del recorrido (hash)", () => {
  it("acepta #paso-N y N dentro del rango", () => {
    expect(indiceDePaso("#paso-1", 5)).toBe(0);
    expect(indiceDePaso("#paso-5", 5)).toBe(4);
    expect(indiceDePaso("3", 5)).toBe(2);
  });

  it.each(["", null, undefined, "#paso-0", "#paso-6", "#paso-x", "#estado-del-piloto", "#paso-3 ; x", "#paso-123"])(
    "ignora %j (un hash ajeno no mueve el recorrido)",
    (valor) => {
      expect(indiceDePaso(valor, 5)).toBeNull();
    },
  );

  it("hashDePaso e indiceDePaso son inversos y el enlace profundo apunta a /demo", () => {
    for (let n = 1; n <= 5; n++) expect(indiceDePaso(hashDePaso(n), 5)).toBe(n - 1);
    expect(enlaceDePaso(3)).toBe("/demo#paso-3");
  });
});

describe("RecorridoDemo (render inicial)", () => {
  const html = (n = true) =>
    renderToStaticMarkup(createElement(RecorridoDemo, { pasos: pasosRecorrido({ entradaDemoDisponible: n }) }));

  it("empieza en el paso 1 con progreso accesible, Saltar y navegación", () => {
    const out = html();
    expect(out).toContain("Paso 1 de 5");
    expect(out).toContain('role="progressbar"');
    expect(out).toContain('aria-valuenow="1"');
    expect(out).toContain("Saltar");
    expect(out).toContain("Siguiente");
    expect(out).toContain('href="/solicitar"');
  });

  it("marca el paso actual con aria-current y todos los controles miden 44 px o más", () => {
    const out = html();
    expect(out.match(/aria-current="step"/g)).toHaveLength(1);
    for (const boton of out.match(/<button[^>]*>/g) ?? []) expect(boton).toMatch(/min-h-1[12]|size-11/);
  });

  it("sin entrada de ejemplo cuenta 4 pasos", () => {
    expect(html(false)).toContain("Paso 1 de 4");
  });

  it("no filtra el token de seguimiento en el paso inicial (solo viaja en el paso 5)", () => {
    expect(html()).not.toContain(TOKEN_SEGUIMIENTO_DEMO);
  });
});
