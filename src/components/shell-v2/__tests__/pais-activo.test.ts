import { afterEach, describe, expect, it, vi } from "vitest";
import { fijarPaisActivo, leerPaisActivo, leerPaisActivoEnServidor, suscribirPaisActivo } from "../pais-activo";

afterEach(() => fijarPaisActivo(undefined));

describe("pais-activo (store externo del país del asistente)", () => {
  it("arranca en undefined: nadie fijó país", () => {
    expect(leerPaisActivo()).toBeUndefined();
  });
  it("fijar notifica a los suscritos y se lee el valor nuevo", () => {
    const oyente = vi.fn();
    const baja = suscribirPaisActivo(oyente);
    fijarPaisActivo("MX");
    expect(oyente).toHaveBeenCalledTimes(1);
    expect(leerPaisActivo()).toBe("MX");
    baja();
  });
  it("distingue null (Colombia fijada) de undefined (sin fijar): ambos notifican", () => {
    const oyente = vi.fn();
    const baja = suscribirPaisActivo(oyente);
    fijarPaisActivo(null);
    expect(leerPaisActivo()).toBeNull();
    fijarPaisActivo(undefined);
    expect(leerPaisActivo()).toBeUndefined();
    expect(oyente).toHaveBeenCalledTimes(2);
    baja();
  });
  it("limpiar (undefined) notifica", () => {
    fijarPaisActivo("XX");
    const oyente = vi.fn();
    const baja = suscribirPaisActivo(oyente);
    fijarPaisActivo(undefined);
    expect(oyente).toHaveBeenCalledTimes(1);
    baja();
  });
  it("fijar el mismo valor no notifica (evita renders inútiles)", () => {
    fijarPaisActivo("MX");
    const oyente = vi.fn();
    const baja = suscribirPaisActivo(oyente);
    fijarPaisActivo("MX");
    expect(oyente).not.toHaveBeenCalled();
    baja();
  });
  it("tras la baja ya no recibe avisos", () => {
    const oyente = vi.fn();
    suscribirPaisActivo(oyente)();
    fijarPaisActivo("MX");
    expect(oyente).not.toHaveBeenCalled();
  });
  it("el snapshot del servidor es SIEMPRE undefined, aunque haya un país fijado (hidratación coherente)", () => {
    fijarPaisActivo("MX");
    expect(leerPaisActivoEnServidor()).toBeUndefined();
  });
});
