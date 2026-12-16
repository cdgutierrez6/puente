import { describe, expect, it } from "vitest";
import { ErrorCargaMapa, cargarZonas } from "../clienteMapa";
import { RespuestaMapaInvalida } from "../zonas";

const zona = { codMpio: "1", nombre: "A", lat: 1, lng: 1, total: 5, criticos: 0, desactualizados: 0 };
const respuesta = (cuerpo: unknown, init?: ResponseInit) => Promise.resolve(new Response(JSON.stringify(cuerpo), init));
const senal = () => new AbortController().signal;

describe("cargarZonas", () => {
  it("devuelve las zonas validadas", async () => {
    const f = (() => respuesta({ data: [zona] })) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).resolves.toEqual([zona]);
  });

  it("un HTTP no-ok lanza ErrorCargaMapa con el estado (no se traga)", async () => {
    const f = (() => respuesta({}, { status: 429 })) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).rejects.toMatchObject({ name: "ErrorCargaMapa", estado: 429 });
  });

  it("un fallo de red lanza ErrorCargaMapa", async () => {
    const f = (() => Promise.reject(new TypeError("Failed to fetch"))) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).rejects.toBeInstanceOf(ErrorCargaMapa);
  });

  it("un cuerpo con forma inesperada lanza RespuestaMapaInvalida", async () => {
    const f = (() => respuesta({ data: [{ nombre: 1 }] })) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).rejects.toBeInstanceOf(RespuestaMapaInvalida);
  });

  it("un JSON ilegible también es error, no un mapa vacío", async () => {
    const f = (() => Promise.resolve(new Response("<html>"))) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).rejects.toThrow();
  });

  it("propaga AbortError sin envolverlo", async () => {
    const f = (() => Promise.reject(new DOMException("abortado", "AbortError"))) as unknown as typeof fetch;
    await expect(cargarZonas(senal(), f)).rejects.toMatchObject({ name: "AbortError" });
  });
});
