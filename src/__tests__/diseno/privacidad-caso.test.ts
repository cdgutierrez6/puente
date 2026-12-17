import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TEXTO_ENLACE_SALE_DE_PUENTE, TODOS_LOS_TEXTOS_SOS } from "@/components/sos/textos";
import { cargarBorrador, guardarBorrador } from "@/components/solicitar/borrador";
import { componerMensajeCompartir } from "@/components/sos/compartir";
import { codificarPlusCode } from "@/lib/pluscode";
import { esRutaConMiCaso, pestanasInferiores } from "@/components/shell-v2/navegacion";
import { CLAVE_BORRADOR, CLAVE_SEGUIMIENTO, CLAVE_ULTIMO_CASO, olvidarCasoEnEsteTelefono } from "@/lib/almacen-seguimiento";
import { RAIZ, encontrarPatrocinio, sinComentarios } from "./utiles";

/**
 * Privacidad de quien comparte ubicación o recuerda su caso en el teléfono (R3.1, criterio 4).
 * El render del flujo de compartir se prueba en src/components/sos/__tests__/compartir-ubicacion.test.ts;
 * aquí viven los invariantes de privacidad de textos, rutas y borrado.
 */
describe("compartir ubicación", () => {
  it("el mensaje lleva el Plus Code y nunca latitud/longitud sueltas", () => {
    const plusCode = codificarPlusCode(4.711, -74.0721);
    const mensaje = componerMensajeCompartir({ plusCode, radioM: 30, numeroEmergencia: "123" });
    expect(mensaje).toContain(plusCode);
    expect(mensaje).not.toMatch(/-?\d{1,3}\.\d{4,}/); // ningún decimal de coordenada
  });

  it("existe el aviso de que el mensaje sale del control de Puente, y es parte del copy vigilado", () => {
    expect(TEXTO_ENLACE_SALE_DE_PUENTE).toMatch(/sale de Puente/);
    expect(TEXTO_ENLACE_SALE_DE_PUENTE).toMatch(/no controla/);
    expect(TODOS_LOS_TEXTOS_SOS).toContain(TEXTO_ENLACE_SALE_DE_PUENTE);
    expect(encontrarPatrocinio(TEXTO_ENLACE_SALE_DE_PUENTE)).toEqual([]);
  });

  it("un Plus Code de 10 dígitos es ~14 m: el mensaje debe acompañarlo del margen cuando se conoce", () => {
    const m = componerMensajeCompartir({ plusCode: "8FVC9G8F+6X", radioM: 120, numeroEmergencia: "123" });
    expect(m).toContain("120 metros");
  });
});

const leerFuente = (ruta: string) => sinComentarios(readFileSync(join(RAIZ, ruta), "utf8"));

describe("compartir ubicación: cableado real (render en compartir-ubicacion.test.ts)", () => {
  it("CompartirUbicacion.tsx pinta el aviso y recorta el Plus Code según la precisión", () => {
    const fuente = leerFuente("src/components/sos/CompartirUbicacion.tsx");
    expect(fuente).toContain("TEXTO_ENLACE_SALE_DE_PUENTE");
    expect(fuente).toContain("plusCodeSegunPrecision");
  });
});

describe("'Mi caso': la credencial solo se pinta donde aporta y se puede borrar", () => {
  const ENLACE = "/seguimiento/abc123";

  it.each(["/seguimiento", "/seguimiento/abc123", "/solicitar"])("en %s sí hay ruta de 'Mi caso'", (ruta) => {
    expect(esRutaConMiCaso(ruta)).toBe(true);
  });

  it.each(["/mapa", "/recursos", "/preguntas-frecuentes", "/", "/sos", "/solicitarx"])(
    "en %s no se pinta (el token no debe quedar en el DOM)",
    (ruta) => {
      expect(esRutaConMiCaso(ruta)).toBe(false);
      const tabs = pestanasInferiores("123", "abc123", esRutaConMiCaso(ruta));
      expect(tabs.map((t) => t.clave)).not.toContain("mi-caso");
      expect(JSON.stringify(tabs)).not.toContain("abc123");
    },
  );

  it("donde sí aplica, la pestaña lleva el token en el href", () => {
    const tabs = pestanasInferiores("123", "abc123", esRutaConMiCaso("/seguimiento/abc123"));
    expect(tabs.find((t) => t.clave === "mi-caso")?.href).toBe(ENLACE);
  });

  it("BarraInferior decide por ruta y ofrece borrar con la función de la fuente única", () => {
    const fuente = leerFuente("src/components/shell-v2/BarraInferior.tsx");
    expect(fuente).toContain("esRutaConMiCaso(pathname)");
    // El borrado vive en UN módulo (`caso-guardado`), compartido con el control de escritorio.
    expect(fuente).toContain("borrarCasoGuardado()");
    expect(leerFuente("src/components/shell-v2/caso-guardado.ts")).toContain("olvidarCasoEnEsteTelefono(window.localStorage)");
    expect(fuente).toContain("Borrar este caso de este teléfono");
    // No promete lo que no hace: el borrado es local, el caso sigue en Puente.
    expect(fuente).toContain("El caso en Puente no se borra");
  });

  it("el control de escritorio decide por la MISMA ruta, borra por la misma función y no promete más", () => {
    const fuente = leerFuente("src/components/shell-v2/BorrarCasoEscritorio.tsx");
    expect(fuente).toContain("esRutaConMiCaso(pathname)");
    expect(fuente).toContain("borrarCasoGuardado()");
    expect(fuente).not.toContain("olvidarCasoEnEsteTelefono"); // nada duplicado: solo el módulo compartido lo llama
    expect(fuente).not.toContain("localStorage");
    expect(fuente).toContain("El caso en Puente no se borra");
  });

  it("borrar quita el caso, el token y el borrador sin enviar, y de nada más", () => {
    const almacen = new Map([
      [CLAVE_ULTIMO_CASO, "c"],
      [CLAVE_SEGUIMIENTO, "t"],
      [CLAVE_BORRADOR, '{"v":1}'],
      ["otra", "x"],
    ]);
    olvidarCasoEnEsteTelefono({ removeItem: (k) => void almacen.delete(k) });
    expect([...almacen.keys()]).toEqual(["otra"]);
  });

  it("el borrador que guarda el asistente se guarda bajo la MISMA clave que 'borrar mi caso' quita", () => {
    // Si alguien renombra la clave en un solo lado, el texto libre de la persona sobreviviría al borrado.
    const datos = new Map<string, string>();
    const almacen = {
      getItem: (k: string) => datos.get(k) ?? null,
      setItem: (k: string, v: string) => void datos.set(k, v),
      removeItem: (k: string) => void datos.delete(k),
    };
    guardarBorrador(almacen, { texto: "estoy en el techo", municipio: { codDane: "86001", etiqueta: "Mocoa — Putumayo" }, via: "AUTO_REPORTE" });
    expect(cargarBorrador(almacen)).not.toBeNull();
    expect(datos.has(CLAVE_BORRADOR)).toBe(true);
    olvidarCasoEnEsteTelefono(almacen);
    expect(datos.size).toBe(0);
    expect(cargarBorrador(almacen)).toBeNull();
  });
});
