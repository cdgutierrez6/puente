import { describe, it, expect } from "vitest";
import {
  CLAVE_BORRADOR,
  TTL_BORRADOR_MS,
  borrarBorrador,
  cargarBorrador,
  guardarBorrador,
  type AlmacenBorrador,
} from "../borrador";
import { MAX_TEXTO } from "../constantes";

function almacenEnMemoria(): AlmacenBorrador & { datos: Map<string, string> } {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (k) => datos.get(k) ?? null,
    setItem: (k, v) => void datos.set(k, v),
    removeItem: (k) => void datos.delete(k),
  };
}
const roto: AlmacenBorrador = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("cuota");
  },
  removeItem: () => {
    throw new Error("bloqueado");
  },
};
const muni = { codDane: "66001", etiqueta: "Pereira — Risaralda" };

describe("borrador del formulario", () => {
  it("restaura texto, municipio y vía tras guardar", () => {
    const a = almacenEnMemoria();
    guardarBorrador(a, { texto: "Necesitamos agua", municipio: muni, via: "TERCERO" }, 1000);
    expect(cargarBorrador(a, 2000)).toEqual({ texto: "Necesitamos agua", municipio: muni, via: "TERCERO" });
  });

  it("NO guarda nombre ni teléfono (datos personales en un dispositivo posiblemente compartido)", () => {
    const a = almacenEnMemoria();
    guardarBorrador(a, { texto: "hola", municipio: null, via: "AUTO_REPORTE" });
    const crudo = a.datos.get(CLAVE_BORRADOR) ?? "";
    expect(Object.keys(JSON.parse(crudo)).sort()).toEqual(["guardadoEn", "municipio", "texto", "v", "via"]);
  });

  it("un borrador vacío borra el guardado en vez de conservarlo", () => {
    const a = almacenEnMemoria();
    guardarBorrador(a, { texto: "algo", municipio: null, via: "AUTO_REPORTE" });
    guardarBorrador(a, { texto: "   ", municipio: null, via: "AUTO_REPORTE" });
    expect(a.datos.has(CLAVE_BORRADOR)).toBe(false);
  });

  it("caduca pasado el TTL y lo elimina", () => {
    const a = almacenEnMemoria();
    guardarBorrador(a, { texto: "algo", municipio: null, via: "AUTO_REPORTE" }, 0);
    expect(cargarBorrador(a, TTL_BORRADOR_MS)).not.toBeNull();
    expect(cargarBorrador(a, TTL_BORRADOR_MS + 1)).toBeNull();
    expect(a.datos.has(CLAVE_BORRADOR)).toBe(false);
  });

  it.each([
    ["JSON inválido", "{no"],
    ["versión desconocida", JSON.stringify({ v: 99, guardadoEn: 1, texto: "x" })],
    ["sin texto", JSON.stringify({ v: 1, guardadoEn: 1 })],
    ["null", "null"],
  ])("descarta contenido corrupto: %s", (_n, crudo) => {
    const a = almacenEnMemoria();
    a.setItem(CLAVE_BORRADOR, crudo);
    expect(cargarBorrador(a, 10)).toBeNull();
  });

  it("sanea campos: municipio mal formado -> null, vía desconocida -> AUTO_REPORTE, texto al tope", () => {
    const a = almacenEnMemoria();
    a.setItem(
      CLAVE_BORRADOR,
      JSON.stringify({
        v: 1,
        guardadoEn: 5,
        texto: "x".repeat(MAX_TEXTO + 50),
        municipio: { codDane: "abc", etiqueta: "x" },
        via: "OTRA",
      }),
    );
    const b = cargarBorrador(a, 10);
    expect(b?.texto).toHaveLength(MAX_TEXTO);
    expect(b?.municipio).toBeNull();
    expect(b?.via).toBe("AUTO_REPORTE");
  });

  it("un almacenamiento bloqueado o ausente nunca lanza", () => {
    const b = { texto: "algo", municipio: null, via: "AUTO_REPORTE" as const };
    expect(() => guardarBorrador(roto, b)).not.toThrow();
    expect(cargarBorrador(roto)).toBeNull();
    expect(() => borrarBorrador(roto)).not.toThrow();
    expect(cargarBorrador(null)).toBeNull();
    expect(() => guardarBorrador(null, b)).not.toThrow();
  });
});
