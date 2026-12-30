import { describe, expect, it } from "vitest";
import { exigirAccionPermitida, TEXTO_DE_ENVIO } from "../lib/ayudas.mjs";
import { esBaseLocal } from "../lib/config.mjs";
import { validarCapitulo } from "../lib/capitulo.mjs";
import { entrarComoCoordinadorDeEjemplo } from "../lib/panel-local.mjs";

const PROD = "https://puente-ayuda.vercel.app";
const LOCAL = "http://localhost:3921";

describe("esBaseLocal", () => {
  it("acepta solo localhost/127.0.0.1 en 3921-3929 y 3941-3949", () => {
    for (const u of [LOCAL, "http://127.0.0.1:3929", "http://localhost:3925", "http://localhost:3941", "http://127.0.0.1:3949"]) expect(esBaseLocal(u), u).toBe(true);
  });
  it("rechaza producción, otros puertos, https y trucos de host", () => {
    for (const u of [PROD, "http://localhost:3930", "http://localhost:3920", "http://localhost:3931", "http://localhost:3940", "http://localhost:3950", "https://localhost:3921", "http://localhost:3921.evil.com", "http://evil.com/http://localhost:3921", "http://localhost:39210", ""]) {
      expect(esBaseLocal(u), u).toBe(false);
    }
  });
});

describe("exigirAccionPermitida (producción es de solo lectura)", () => {
  it("escribir en un campo contra producción lanza; en local no", () => {
    expect(() => exigirAccionPermitida(PROD, "escribir")).toThrow(/prohibido/);
    expect(() => exigirAccionPermitida(LOCAL, "escribir")).not.toThrow();
  });

  it("un clic de envío/entrada/pago contra producción lanza; navegar ('Siguiente') no", () => {
    for (const t of ["Enviar solicitud", "Publicar", "Confirmar", "Entrar como coordinador", "Iniciar sesión", "Pagar", "Donar", /^Aportar/]) {
      expect(() => exigirAccionPermitida(PROD, "clic", t), String(t)).toThrow(/envío/);
    }
    for (const t of ["Siguiente", "Lista", /^Agua/, "Aplicar filtros"]) expect(() => exigirAccionPermitida(PROD, "clic", t), String(t)).not.toThrow();
  });

  it("en local cualquier clic es válido (datos de siembra)", () => {
    expect(() => exigirAccionPermitida(LOCAL, "clic", "Tomar caso")).not.toThrow();
    expect(() => exigirAccionPermitida(LOCAL, "clic", "Entrar como coordinador de ejemplo")).not.toThrow();
  });

  it("el patrón de envío no es vacío (un cambio que lo vacíe rompe esto)", () => {
    expect(TEXTO_DE_ENVIO.test("enviar")).toBe(true);
  });

  it("entrarComoCoordinadorDeEjemplo se niega contra producción antes de tocar la página", async () => {
    await expect(entrarComoCoordinadorDeEjemplo({}, { base: PROD })).rejects.toThrow(/solo corre contra una instancia local/);
  });
});

describe("validarCapitulo", () => {
  const escena = { tipo: "movil", ruta: "/", narracion: "Hola." };
  const ok = { id: "c-x", titulo: "X", escenas: [escena] };

  it("acepta un capítulo mínimo y uno con base local y oculta", () => {
    expect(validarCapitulo(ok)).toBe(ok);
    expect(() => validarCapitulo({ ...ok, base: LOCAL, oculta: ["correos"] })).not.toThrow();
  });

  it("rechaza base de producción y puerto fuera de rango", () => {
    expect(() => validarCapitulo({ ...ok, base: PROD })).toThrow(/instancia local/);
    expect(() => validarCapitulo({ ...ok, base: "http://localhost:3930" })).toThrow(/instancia local/);
  });

  it("rechaza id, escenas y campos mal formados, y lista TODOS los problemas", () => {
    let mensaje = "";
    try {
      validarCapitulo({ id: "Mal Id", escenas: [{ tipo: "otro", narracion: " " }, { tipo: "diapositiva", narracion: "x" }, { tipo: "movil", narracion: "x" }], oculta: [""] });
    } catch (e) {
      mensaje = e.message;
    }
    for (const frag of ["id inválido", "falta titulo", "oculta", "escena 1: tipo inválido", "escena 1: falta narracion", "escena 2: falta diapositiva", "escena 3: falta ruta"]) expect(mensaje, frag).toContain(frag);
  });
});
