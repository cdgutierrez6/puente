import { describe, expect, it, vi } from "vitest";
import { atenderNavegacion, marcarEntrada, pasoDelHistorial, pasoPermitido, registrarPaso, type SituacionDelAsistente } from "../historial-pasos";
import { RESPUESTAS_INICIALES, type Respuestas } from "../respuestas";

const conLugar: Respuestas = { ...RESPUESTAS_INICIALES, municipio: { tipo: "opcion", codigo: "66001", nombre: "Pereira" } };
const completas: Respuestas = { ...conLugar, categorias: ["AGUA_POTABLE"] };
const enMexico: Respuestas = { ...completas, pais: { tipo: "opcion", codigo: "MX", nombre: "México" } };

function historial(state: unknown = null) {
  const h = {
    state,
    pushState: vi.fn((s: unknown) => void (h.state = s)),
    replaceState: vi.fn((s: unknown) => void (h.state = s)),
    back: vi.fn(),
  };
  return h;
}
const situacion = (parcial: Partial<SituacionDelAsistente> = {}): SituacionDelAsistente => ({
  paso: 1,
  r: completas,
  modoDemo: true,
  hayConfirmacion: false,
  ...parcial,
});

describe("registrarPaso", () => {
  it("avanzar crea una entrada; volver al paso anterior usa back()", () => {
    const h = historial();
    expect(registrarPaso(h, 1, 2)).toBe(false);
    expect(pasoDelHistorial(h.state)).toBe(2);
    expect(registrarPaso(h, 2, 1)).toBe(true);
    expect(h.back).toHaveBeenCalledOnce();
  });
});

describe("tras recargar", () => {
  it("la entrada actual vuelve a ser el paso 1 y conserva lo que guarda el router", () => {
    const h = historial({ puentePaso: 3, puenteDe: 2, __NA: true });
    marcarEntrada(h);
    expect(h.state).toEqual({ puentePaso: 1, __NA: true });
    // Siguiente y «Atrás» de la pantalla: vuelve al 1, no salta al 3 de antes.
    registrarPaso(h, 1, 2);
    registrarPaso(h, 2, 1);
    expect(h.back).toHaveBeenCalledOnce();
  });
});

describe("Atrás y Adelante del navegador", () => {
  it("no deja ver un paso que las respuestas ya no permiten", () => {
    expect(pasoPermitido(2, enMexico, true)).toBe(1);
    expect(pasoPermitido(5, conLugar, true)).toBe(2);
    expect(pasoPermitido(5, completas, true)).toBe(5);
  });

  it("si la entrada bloqueada no cambiaría nada a la vista, la salta", () => {
    const h = historial({ puentePaso: 3 });
    expect(atenderNavegacion(h, h.state, situacion({ r: RESPUESTAS_INICIALES }))).toBeNull();
    expect(h.back).toHaveBeenCalledOnce();
  });

  it("si cambia la vista, muestra el paso permitido y corrige la entrada", () => {
    const h = historial({ puentePaso: 5, puenteDe: 3 });
    expect(atenderNavegacion(h, h.state, situacion({ paso: 3, r: conLugar }))).toBe(2);
    expect(h.state).toEqual({ puentePaso: 2 });
  });

  it("con la confirmación a la vista salta las entradas de los pasos y no toca las demás", () => {
    const h = historial();
    expect(atenderNavegacion(h, { puentePaso: 3 }, situacion({ hayConfirmacion: true }))).toBeNull();
    expect(h.back).toHaveBeenCalledOnce();
    atenderNavegacion(h, { __NA: true }, situacion({ hayConfirmacion: true }));
    expect(h.back).toHaveBeenCalledOnce();
  });

  it("ignora un popstate sin estado (salto a #contenido)", () => {
    expect(atenderNavegacion(historial(), null, situacion({ paso: 3 }))).toBeNull();
  });
});
