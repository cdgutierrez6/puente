import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/core/incidentes/activo", () => ({ getIncidenteActivo: vi.fn() }));
// unstable_cache necesita el runtime de Next; aquí se prueba la lógica del componente, no la caché.
vi.mock("next/cache", () => ({ unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn }));

import { SimulacroBanner } from "@/components/SimulacroBanner";
import { getIncidenteActivo } from "@/core/incidentes/activo";

const mock = vi.mocked(getIncidenteActivo);

beforeEach(() => {
  mock.mockReset();
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

describe("SimulacroBanner", () => {
  it("renderiza el aviso cuando el incidente activo es SIMULACRO", async () => {
    mock.mockResolvedValue({ id: "i", fase: "AGUDA", esSimulacro: true, nombre: "Demo" });
    const el = await SimulacroBanner();
    expect(el).not.toBeNull();
  });

  it("no renderiza nada si el incidente es real", async () => {
    mock.mockResolvedValue({ id: "i", fase: "AGUDA", esSimulacro: false, nombre: "Sismo real" });
    expect(await SimulacroBanner()).toBeNull();
  });

  it("no renderiza nada si no hay incidente activo", async () => {
    mock.mockResolvedValue(null);
    expect(await SimulacroBanner()).toBeNull();
  });

  // FAIL-SAFE: la BD caída no debe derribar el contenido de vida (123, /recursos). `mockImplementation`
  // con función async (en vez de mockRejectedValue) crea la promesa rechazada al llamarla, ya dentro
  // del try/catch del componente: no queda una rechazada huérfana que vitest marque como error.
  it("si la BD lanza, devuelve null en vez de propagar el error", async () => {
    mock.mockImplementation(async () => {
      throw new Error("connection refused");
    });
    await expect(SimulacroBanner()).resolves.toBeNull();
  });

  const html = async (props?: { plegable?: boolean }) =>
    renderToStaticMarkup((await SimulacroBanner(props)) as ReturnType<typeof createElement>);

  it("por defecto (v1) no lleva botón: el texto completo, tal cual", async () => {
    mock.mockResolvedValue({ id: "i", fase: "AGUDA", esSimulacro: true, nombre: "Sismo ejemplo" });
    const out = await html();
    expect(out).toContain("no una emergencia real");
    expect(out).not.toContain("<button");
  });

  it("plegable (shell v2): fila con 'Ver detalles' y el texto completo sigue en el documento", async () => {
    mock.mockResolvedValue({ id: "i", fase: "AGUDA", esSimulacro: true, nombre: "Sismo ejemplo" });
    const out = await html({ plegable: true });
    expect(out).toContain('role="status"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain("Ver detalles");
    expect(out).toContain("«Sismo ejemplo»");
    expect(out).toContain("no una emergencia real");
  });
});
