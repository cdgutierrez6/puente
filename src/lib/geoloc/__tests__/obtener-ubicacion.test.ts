import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  obtenerUbicacion,
  resultadoDesdeLectura,
  type GeolocationLike,
  type PosicionLike,
} from "../obtener-ubicacion";

const pos = (accuracy: number, latitude = 4.6, longitude = -74.1): PosicionLike => ({
  coords: { latitude, longitude, accuracy },
});

/** Doble de prueba: expone los callbacks para disparar lecturas a voluntad. */
function geoFalsa() {
  let exito: (p: PosicionLike) => void = () => {};
  let error: (e: { code: number }) => void = () => {};
  const clearWatch = vi.fn();
  const geo: GeolocationLike = {
    watchPosition: (ok, ko) => {
      exito = ok;
      error = ko;
      return 7;
    },
    clearWatch,
  };
  return { geo, clearWatch, lectura: (p: PosicionLike) => exito(p), fallo: (code: number) => error({ code }) };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("obtenerUbicacion", () => {
  it("contexto no seguro: ni siquiera consulta la API", async () => {
    const f = geoFalsa();
    const watch = vi.spyOn(f.geo, "watchPosition");
    expect(await obtenerUbicacion(f.geo, false)).toMatchObject({ ok: false, motivo: "contexto-no-seguro" });
    expect(watch).not.toHaveBeenCalled();
  });

  it("sin API: no-soportado", async () => {
    expect(await obtenerUbicacion(undefined, true)).toMatchObject({ ok: false, motivo: "no-soportado" });
  });

  it("lectura <= 50 m termina de inmediato, es precisa y apaga el GPS", async () => {
    const f = geoFalsa();
    const p = obtenerUbicacion(f.geo, true);
    f.lectura(pos(30.2));
    const r = await p;
    expect(r).toMatchObject({ ok: true, nivel: "precisa", radioM: 31 });
    expect(f.clearWatch).toHaveBeenCalledWith(7);
  });

  it("se queda con la mejor lectura de la ventana (aproximada)", async () => {
    const f = geoFalsa();
    const p = obtenerUbicacion(f.geo, true, { ventanaMs: 5000 });
    f.lectura(pos(400, 1, 1));
    f.lectura(pos(120, 2, 2));
    f.lectura(pos(300, 3, 3)); // peor: se ignora
    await vi.advanceTimersByTimeAsync(5000);
    const r = await p;
    expect(r).toMatchObject({ ok: true, nivel: "aproximada", radioM: 120, coordenadas: { latitud: 2, longitud: 2 } });
    expect(f.clearWatch).toHaveBeenCalledTimes(1);
  });

  it("> 500 m: sin coordenadas en el resultado y cae a selects", async () => {
    const f = geoFalsa();
    const p = obtenerUbicacion(f.geo, true, { ventanaMs: 1000 });
    f.lectura(pos(2500));
    await vi.advanceTimersByTimeAsync(1000);
    const r = await p;
    expect(r).toMatchObject({ ok: false, motivo: "precision-insuficiente" });
    expect(JSON.stringify(r)).not.toContain("4.6");
    expect(r.politica.caerASelects).toBe(true);
  });

  it("sin ninguna lectura al vencer la ventana: no-disponible", async () => {
    const f = geoFalsa();
    const p = obtenerUbicacion(f.geo, true, { ventanaMs: 1000 });
    f.fallo(2);
    await vi.advanceTimersByTimeAsync(1000);
    expect(await p).toMatchObject({ ok: false, motivo: "no-disponible" });
  });

  it("permiso denegado es inmediato", async () => {
    const f = geoFalsa();
    const p = obtenerUbicacion(f.geo, true);
    f.fallo(1);
    expect(await p).toMatchObject({ ok: false, motivo: "permiso-denegado" });
    expect(f.clearWatch).toHaveBeenCalled();
  });

  it("abortar cancela y apaga el GPS", async () => {
    const f = geoFalsa();
    const ctrl = new AbortController();
    const p = obtenerUbicacion(f.geo, true, { senal: ctrl.signal });
    ctrl.abort();
    expect(await p).toMatchObject({ ok: false, motivo: "cancelada" });
    expect(f.clearWatch).toHaveBeenCalledWith(7);
  });

  it("lecturas con accuracy inválido no cuentan", () => {
    expect(resultadoDesdeLectura(pos(NaN))).toMatchObject({ ok: false });
    expect(resultadoDesdeLectura(null)).toMatchObject({ ok: false, motivo: "no-disponible" });
  });
});
