import { describe, it, expect, vi, afterEach } from "vitest";
import { anunciar, EVENTO_ANUNCIO } from "../anuncios";

afterEach(() => vi.unstubAllGlobals());

describe("anunciar", () => {
  it("no hace nada (ni lanza) en el servidor, donde no hay window", () => {
    expect(() => anunciar({ tipo: "ok", texto: "x" })).not.toThrow();
  });

  it("emite un evento con el aviso en el detalle", () => {
    const ventana = new EventTarget();
    vi.stubGlobal("window", ventana);
    const alRecibir = vi.fn();
    ventana.addEventListener(EVENTO_ANUNCIO, alRecibir);

    anunciar({ tipo: "error", texto: "falló" });

    expect(alRecibir).toHaveBeenCalledOnce();
    expect((alRecibir.mock.calls[0][0] as CustomEvent).detail).toEqual({ tipo: "error", texto: "falló" });
  });
});
