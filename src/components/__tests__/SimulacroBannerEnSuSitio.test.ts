import { Suspense, createElement, type ReactElement } from "react";
import { vi, describe, it, expect, afterEach } from "vitest";

const banda = vi.hoisted(() => ({ SimulacroBanner: vi.fn() }));
vi.mock("@/components/SimulacroBanner", () => banda);

import { PLAZO_AVISO_MS, SimulacroBannerEnSuSitio } from "@/components/SimulacroBannerEnSuSitio";

const AVISO = createElement("div", null, "SIMULACRO");

afterEach(() => {
  vi.useRealTimers();
});

describe("SimulacroBannerEnSuSitio", () => {
  it("con la lectura a tiempo, el aviso sale tal cual (sin Suspense: no empuja la página después)", async () => {
    banda.SimulacroBanner.mockResolvedValue(AVISO);
    expect(await SimulacroBannerEnSuSitio({ plegable: true })).toBe(AVISO);
    expect(banda.SimulacroBanner).toHaveBeenCalledWith({ plegable: true });
  });

  it("con la BD lenta no retiene la página: deja el aviso en Suspense al vencer el plazo", async () => {
    vi.useFakeTimers();
    banda.SimulacroBanner.mockReturnValue(new Promise(() => {}));
    const pendiente = SimulacroBannerEnSuSitio();
    await vi.advanceTimersByTimeAsync(PLAZO_AVISO_MS);
    expect(((await pendiente) as ReactElement).type).toBe(Suspense);
  });
});
