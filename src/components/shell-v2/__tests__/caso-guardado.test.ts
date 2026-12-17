import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => undefined }) }));

import { CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO } from "@/lib/almacen-seguimiento";
import { borrarCasoGuardado, hayTokenUsable, leerTokenGuardado } from "../caso-guardado";
import {
  BorrarCasoEscritorio,
  TEXTO_BORRADO_LISTO_ESCRITORIO,
  TEXTO_CONFIRMAR_BORRADO_ESCRITORIO,
} from "../BorrarCasoEscritorio";
import { CabeceraV2 } from "../CabeceraV2";

/** `window` mínimo: el módulo solo necesita localStorage y poder avisar a la pestaña actual. */
function simularVentana(almacen: Map<string, string>, bloqueado = false) {
  const eventos: string[] = [];
  const localStorage = {
    getItem: (k: string) => {
      if (bloqueado) throw new Error("SecurityError");
      return almacen.get(k) ?? null;
    },
    removeItem: (k: string) => {
      if (bloqueado) throw new Error("SecurityError");
      almacen.delete(k);
    },
  };
  vi.stubGlobal("window", { localStorage, dispatchEvent: (e: Event) => void eventos.push(e.type) });
  return eventos;
}

afterEach(() => vi.unstubAllGlobals());

describe("caso guardado en este dispositivo (una sola fuente para móvil y escritorio)", () => {
  it("borrar quita las dos claves del caso, deja lo demás y avisa a ESTA pestaña", () => {
    const almacen = new Map([
      [CLAVE_ULTIMO_CASO, "c"],
      [CLAVE_SEGUIMIENTO, "tok"],
      ["otra", "x"],
    ]);
    const eventos = simularVentana(almacen);
    expect(leerTokenGuardado()).toBe("tok");
    borrarCasoGuardado();
    expect([...almacen.keys()]).toEqual(["otra"]);
    expect(leerTokenGuardado()).toBeNull();
    expect(eventos).toEqual(["storage"]); // sin esto "Mi caso" y el botón seguirían a la vista
  });

  it("con el almacenamiento bloqueado no revienta y también avisa", () => {
    const eventos = simularVentana(new Map(), true);
    expect(leerTokenGuardado()).toBeNull();
    expect(() => borrarCasoGuardado()).not.toThrow();
    expect(eventos).toEqual(["storage"]);
  });

  it("un token vacío o en blanco no cuenta como caso", () => {
    expect(hayTokenUsable(null)).toBe(false);
    expect(hayTokenUsable("   ")).toBe(false);
    expect(hayTokenUsable("abc")).toBe(true);
  });
});

describe("BorrarCasoEscritorio", () => {
  const marcado = () => renderToStaticMarkup(createElement(BorrarCasoEscritorio));

  it("en el servidor (sin caso conocido) no pinta el botón, y todo el control es solo de escritorio", () => {
    const out = marcado();
    expect(out).not.toContain("Borrar mi caso");
    expect(out).toContain('class="hidden md:block"');
  });

  it("el diálogo es modal nativo, tiene nombre, y la opción segura (Cancelar) lleva el foco inicial", () => {
    const out = marcado();
    expect(out).toContain("<dialog");
    expect(out).toContain('aria-labelledby="borrar-caso-titulo"');
    expect(out).toContain(">Cancelar</button>");
    // React no emite `autofocus` en el HTML del servidor (enfoca en el cliente): se vigila en la fuente.
    const fuente = readFileSync(join(process.cwd(), "src/components/shell-v2/BorrarCasoEscritorio.tsx"), "utf8");
    expect(fuente).toMatch(/autoFocus\s+onClick=\{\(\) => dialogo\.current\?\.close\(\)\}/);
  });

  it("los controles miden al menos 44 px (min-h-11) y el texto es llano y no promete lo que no hace", () => {
    const out = marcado();
    for (const boton of out.match(/<button[^>]*>/g) ?? []) expect(boton).toContain("min-h-11");
    expect(TEXTO_CONFIRMAR_BORRADO_ESCRITORIO).toMatch(/El caso en Puente no se borra/);
    expect(TEXTO_BORRADO_LISTO_ESCRITORIO).toMatch(/El caso en Puente no se borró/);
    expect(`${TEXTO_CONFIRMAR_BORRADO_ESCRITORIO} ${TEXTO_BORRADO_LISTO_ESCRITORIO}`).not.toMatch(
      /rescat|en camino|garantiz|123/i,
    );
  });

  it("el hook del token se llama ANTES de cualquier condición (si no, navegar entre rutas rompe el orden de hooks)", () => {
    const fuente = readFileSync(join(process.cwd(), "src/components/shell-v2/BorrarCasoEscritorio.tsx"), "utf8");
    expect(fuente).toMatch(/const token = useTokenGuardado\(\);/);
    expect(fuente).not.toMatch(/&&[^;\n]*useTokenGuardado\(/);
  });

  it("la cabecera lo monta antes del menú, sin tocar el resto", async () => {
    const flujo = await renderToReadableStream(createElement(CabeceraV2) as never);
    await flujo.allReady;
    const out = await new Response(flujo).text();
    expect(out.indexOf("borrar-caso-titulo")).toBeGreaterThan(-1);
    expect(out.indexOf("borrar-caso-titulo")).toBeLessThan(out.indexOf("<details"));
    expect(out).toContain('aria-label="Puente: ir al inicio"');
  });
});
