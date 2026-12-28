import { afterEach, describe, expect, it, vi } from "vitest";
import { escucharAlAbrir, vozPermitidaEn } from "../voz/al-abrir";
import { detenerVoz } from "../voz/controlador";

function preparar({ activa = true, permiso = "granted", sesion = new Map<string, string>() } = {}) {
  const inicios = vi.fn();
  class Voz {
    start = inicios;
    abort = vi.fn();
  }
  vi.stubGlobal("window", {
    SpeechRecognition: Voz,
    localStorage: { getItem: () => (activa ? "1" : null) },
    sessionStorage: { getItem: (k: string) => sesion.get(k) ?? null, setItem: (k: string, v: string) => sesion.set(k, v) },
  });
  vi.stubGlobal("navigator", { onLine: true, permissions: { query: async () => ({ state: permiso }) } });
  return { inicios, sesion };
}

describe("escuchar al abrir", () => {
  afterEach(() => {
    detenerVoz();
    vi.unstubAllGlobals();
  });

  it("una sola vez por sesión, aunque la página se cargue otra vez", async () => {
    const { inicios } = preparar();
    await Promise.all([escucharAlAbrir(true), escucharAlAbrir(true)]);
    await escucharAlAbrir(true);
    expect(inicios).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["sin instalar", false, {}],
    ["con el modo apagado", true, { activa: false }],
    ["sin permiso concedido", true, { permiso: "prompt" }],
  ])("no abre el micrófono %s", async (_, instalada, opciones) => {
    const { inicios } = preparar(opciones);
    await escucharAlAbrir(instalada);
    expect(inicios).not.toHaveBeenCalled();
  });
});

describe("rutas sin voz", () => {
  it("/sos/cerca promete que nada sale del teléfono: ahí no hay voz; en el resto sí", () => {
    expect(vozPermitidaEn("/sos/cerca")).toBe(false);
    for (const ruta of ["/sos", "/sos/atrapado", "/en-tu-celular", "/"]) expect(vozPermitidaEn(ruta)).toBe(true);
  });
});
