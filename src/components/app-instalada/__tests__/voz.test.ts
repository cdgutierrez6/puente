import { afterEach, describe, expect, it, vi } from "vitest";
import { accionDeComando, interpretarComando } from "../voz/comandos";
import { detenerVoz, escuchar, leerEstadoVoz } from "../voz/controlador";

describe("comandos de voz", () => {
  it.each([
    ["Estoy atrapado", "atrapado"],
    ["ayuda, estoy encerrada", "atrapado"],
    ["¿Dónde estoy?", "ubicacion"],
    ["Llamar a emergencias", "llamar"],
    ["¡Auxilio!", "ayuda"],
  ])("%s -> %s", (oido, comando) => expect(interpretarComando(oido)).toBe(comando));

  it("lo que no es un comando no hace nada", () => {
    for (const oido of ["", "hola", "llamativo"]) expect(interpretarComando(oido)).toBeNull();
  });

  it("llamar no abre ni marca: muestra el botón y lo dice", () => {
    const a = accionDeComando("llamar", "CO");
    expect(a).toMatchObject({ ruta: null, mostrarLlamada: true });
    expect(a.decir).toContain("yo no puedo marcar por ti");
  });

  it("sin país conocido nombra a Colombia y ofrece cambiarlo", () => {
    const a = accionDeComando("atrapado", null);
    expect(a.decir).toContain("para Colombia es el 1 2 3");
    expect(a.decir).toContain("otro país");
    expect(a.ruta).toBe("/sos/atrapado");
  });

  it("con otro país conserva el país y nunca dice 123", () => {
    const a = accionDeComando("atrapado", "MX");
    expect(a.ruta).toBe("/sos/atrapado?pais=MX");
    expect(a.decir).toContain("México");
    expect(a.decir).not.toContain("1 2 3");
    expect(accionDeComando("llamar", "XX").decir).toContain("1 1 2");
  });

  it("un número sin confirmar por una persona se dice como tal", () => {
    for (const pais of ["MX", "CR", "EC", "ES"]) {
      expect(accionDeComando("llamar", pais).decir).toContain("no ha sido confirmado por una persona");
    }
    expect(accionDeComando("llamar", "CO").decir).not.toContain("no ha sido confirmado");
  });

  it("si el país viene de lo guardado, lo dice y cómo cambiarlo", () => {
    expect(accionDeComando("llamar", "MX", true).decir).toContain("el país que guardaste");
    expect(accionDeComando("llamar", "MX").decir).not.toContain("guardaste");
  });

  it("nunca afirma que llamó, avisó o envió", () => {
    for (const c of ["atrapado", "ubicacion", "llamar", "ayuda"] as const) {
      expect(accionDeComando(c, "CO").decir).not.toMatch(/llamé|llamando|avisé|enviado|en camino/i);
    }
  });
});

describe("escucha", () => {
  afterEach(() => {
    detenerVoz();
    vi.unstubAllGlobals();
  });

  function falso() {
    const creados: Record<string, unknown>[] = [];
    class Voz {
      start = vi.fn();
      abort = vi.fn();
      constructor() {
        creados.push(this as unknown as Record<string, unknown>);
      }
    }
    const almacen = { setItem: vi.fn(), removeItem: vi.fn(), getItem: () => "1" };
    vi.stubGlobal("window", { SpeechRecognition: Voz, localStorage: almacen, dispatchEvent: vi.fn() });
    vi.stubGlobal("navigator", { onLine: true });
    return { creados, almacen };
  }
  type Manejadores = { onresult: (e: unknown) => void; onerror: (e: unknown) => void; onend: () => void };
  const ultimo = (c: Record<string, unknown>[]) => c.at(-1) as unknown as Manejadores;

  it("entiende cualquiera de las alternativas", () => {
    const { creados } = falso();
    escuchar();
    ultimo(creados).onresult({ results: [[{ transcript: "a trapa do" }, { transcript: "atrapado" }]] });
    expect(leerEstadoVoz()).toMatchObject({ fase: "entendido", comando: "atrapado" });
  });

  it("sin permiso desactiva el modo", () => {
    const { creados, almacen } = falso();
    escuchar();
    ultimo(creados).onerror({ error: "not-allowed" });
    expect(leerEstadoVoz()).toEqual({ fase: "fallo", motivo: "permiso" });
    expect(almacen.removeItem).toHaveBeenCalled();
  });

  it("si termina sin oír nada lo dice", () => {
    const { creados } = falso();
    escuchar();
    ultimo(creados).onend();
    expect(leerEstadoVoz()).toEqual({ fase: "fallo", motivo: "silencio" });
  });
});
