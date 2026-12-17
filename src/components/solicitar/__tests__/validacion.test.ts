import { describe, it, expect } from "vitest";
import { CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO as CODIGO_SERVIDOR } from "@/core/intake/demo";
import { MAX_TEXTO } from "../constantes";
import {
  MENSAJES,
  MENSAJE_NO_SE_ENVIO,
  MENSAJE_DEMO_NO_REGISTRA,
  CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO,
  errorDeRed,
  interpretarError,
  primerCampoConError,
  sinErrorDe,
  validarFormulario,
} from "../validacion";

const valido = { texto: "Necesitamos agua", codMpio: "66001", autoReporte: true, consentimiento: true };

describe("validarFormulario", () => {
  it("un formulario completo no tiene errores", () => {
    expect(validarFormulario(valido)).toEqual({});
  });

  it("texto vacío, solo espacios, demasiado corto y demasiado largo", () => {
    expect(validarFormulario({ ...valido, texto: "" }).texto).toBe(MENSAJES.textoVacio);
    expect(validarFormulario({ ...valido, texto: "   " }).texto).toBe(MENSAJES.textoVacio);
    expect(validarFormulario({ ...valido, texto: "ay" }).texto).toBe(MENSAJES.textoCorto);
    expect(validarFormulario({ ...valido, texto: "a".repeat(MAX_TEXTO + 1) }).texto).toBe(MENSAJES.textoLargo);
    expect(validarFormulario({ ...valido, texto: "a".repeat(MAX_TEXTO) }).texto).toBeUndefined();
  });

  it("exige municipio elegido y consentimiento solo cuando es autorreporte", () => {
    expect(validarFormulario({ ...valido, codMpio: null }).municipio).toBe(MENSAJES.municipio);
    expect(validarFormulario({ ...valido, consentimiento: false }).consentimiento).toBe(MENSAJES.consentimiento);
    expect(validarFormulario({ ...valido, autoReporte: false, consentimiento: false })).toEqual({});
  });

  it("el foco va al primer error en orden visual", () => {
    const e = validarFormulario({ texto: "", codMpio: null, autoReporte: true, consentimiento: false });
    expect(primerCampoConError(e)).toBe("texto");
    expect(primerCampoConError({ municipio: "x", consentimiento: "y" })).toBe("municipio");
    expect(primerCampoConError({})).toBeNull();
  });
});

describe("interpretarError en demo (403 SOLICITUD_NO_DISPONIBLE_EN_DEMO)", () => {
  it("el código coincide con el del servidor", () => {
    expect(CODIGO_SOLICITUD_NO_DISPONIBLE_EN_DEMO).toBe(CODIGO_SERVIDOR);
  });

  it("muestra el aviso de demo del servidor, sin Reintentar", () => {
    const e = interpretarError(403, { error: "Esto es una demo: no se guarda nada.", codigo: CODIGO_SERVIDOR });
    expect(e.general).toBe("Esto es una demo: no se guarda nada.");
    expect(e.reintentable).toBe(false);
    expect(e.general).not.toBe(MENSAJE_NO_SE_ENVIO);
  });

  it("sin mensaje en el cuerpo usa el aviso propio, que no lleva número fijo", () => {
    const e = interpretarError(403, { codigo: CODIGO_SERVIDOR });
    expect(e.general).toBe(MENSAJE_DEMO_NO_REGISTRA);
    expect(MENSAJE_DEMO_NO_REGISTRA).not.toMatch(/\b123\b/);
  });

  it("un 403 sin ese código sigue siendo el error genérico", () => {
    expect(interpretarError(403, { error: "x" }).general).toBe(MENSAJE_NO_SE_ENVIO);
  });
});

describe("interpretarError", () => {
  it("422 de demo: mensaje legible del servidor y errores en el campo correspondiente", () => {
    const e = interpretarError(422, {
      error: "Esta es una versión de demostración: no se aceptan datos personales.",
      codigo: "DATOS_PERSONALES_EN_DEMO",
      errores: [
        { campo: "contacto.telefono", mensaje: "No ingreses teléfonos reales en la demostración." },
        { campo: "texto", mensaje: "El texto parece contener un correo electrónico." },
        { campo: "texto", mensaje: "El texto parece contener una dirección." },
      ],
    });
    expect(e.general).toMatch(/demostración/);
    expect(e.campos.telefono).toMatch(/teléfonos reales/);
    expect(e.campos.texto).toMatch(/correo/); // solo el primero por campo
    expect(e.reintentable).toBe(false);
  });

  it("422 de municipio inválido y 400 de validación apuntan a su campo", () => {
    expect(
      interpretarError(422, { error: "Municipio inválido", errores: [{ campo: "codMpio", mensaje: "Municipio inválido" }] })
        .campos.municipio,
    ).toBe("Municipio inválido");
    expect(
      interpretarError(400, { error: "Datos inválidos", errores: [{ campo: "texto", mensaje: "Describe brevemente qué necesitas" }] })
        .campos.texto,
    ).toBeTruthy();
  });

  it("un campo del servidor sin control propio solo aparece en el aviso general", () => {
    const e = interpretarError(422, {
      error: "No ingreses direcciones reales en la demostración.",
      errores: [{ campo: "contacto.direccionExacta", mensaje: "x" }],
    });
    expect(e.campos).toEqual({});
    expect(e.general).toMatch(/direcciones/);
  });

  it("cuerpos malformados no rompen y dan un mensaje usable", () => {
    for (const cuerpo of [null, undefined, "texto", 42, { errores: "no-lista" }, { errores: [null, 3, { campo: 1 }] }]) {
      const e = interpretarError(422, cuerpo);
      expect(e.general.length).toBeGreaterThan(0);
      expect(e.campos).toEqual({});
    }
  });

  it("5xx, 503 y 429 son reintentables y no filtran detalles internos", () => {
    for (const status of [500, 502, 503]) {
      const e = interpretarError(status, { error: "Error interno al registrar la solicitud." });
      expect(e.general).toBe(MENSAJE_NO_SE_ENVIO);
      expect(e.reintentable).toBe(true);
    }
    const lim = interpretarError(429, { error: "Demasiadas solicitudes." });
    expect(lim.reintentable).toBe(true);
    expect(lim.general).toMatch(/Lo escrito sigue aquí/);
  });

  it("409 pide renovar la clave de idempotencia", () => {
    const e = interpretarError(409, { error: "x", codigo: "CLAVE_REUSADA" });
    expect(e.renovarClave).toBe(true);
    expect(e.reintentable).toBe(false);
  });

  it("el error de red dice que no se perdió lo escrito y ofrece reintento con la MISMA clave", () => {
    const e = errorDeRed();
    expect(e.general).toBe("No se envió. No perdiste lo escrito.");
    expect(e.reintentable).toBe(true);
    expect(e.renovarClave).toBe(false);
  });
});

describe("sinErrorDe (corregir un campo limpia SU error)", () => {
  it("quita el error del campo editado y conserva los demás", () => {
    const errores = validarFormulario({ ...valido, texto: "", codMpio: null, consentimiento: false });
    expect(Object.keys(errores).sort()).toEqual(["consentimiento", "municipio", "texto"]);

    const tras = sinErrorDe(errores, "texto");
    expect(tras.texto).toBeUndefined();
    expect(tras.municipio).toBe(MENSAJES.municipio);
    expect(tras.consentimiento).toBe(MENSAJES.consentimiento);
  });

  it("no muta el objeto original (React compara por referencia)", () => {
    const errores = { texto: MENSAJES.textoVacio };
    sinErrorDe(errores, "texto");
    expect(errores).toEqual({ texto: MENSAJES.textoVacio });
  });

  it("si el campo no tenía error devuelve el MISMO objeto: setState no re-renderiza", () => {
    const errores = { municipio: MENSAJES.municipio };
    expect(sinErrorDe(errores, "texto")).toBe(errores);
  });

  it("quita también los errores que vienen del servidor (nombre/teléfono/ubicación)", () => {
    const tras = sinErrorDe({ telefono: "Teléfono inválido", ubicacion: "Ubicación inválida" }, "telefono");
    expect(tras).toEqual({ ubicacion: "Ubicación inválida" });
  });
});
