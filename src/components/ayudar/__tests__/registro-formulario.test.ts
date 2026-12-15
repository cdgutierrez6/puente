import { describe, it, expect } from "vitest";
import { registroOrgSchema } from "@/core/organizaciones/schema";
import {
  CATEGORIAS,
  DATOS_INICIALES,
  LIMITES,
  MENSAJE_EMAIL_EN_USO,
  PASO_DE_CAMPO,
  agregarZona,
  alternarCategoria,
  aPayload,
  interpretarRespuesta,
  primerPasoInvalido,
  validarPaso,
  type DatosRegistro,
} from "../registro-formulario";
import { CATEGORIAS_NECESIDAD } from "@/core/domain/enums";

const valido: DatosRegistro = {
  nombre: "Colectivo Manos",
  contactoNombre: "Ana Ruiz",
  email: "ana@manos.org",
  password: "una-clave-larga",
  descripcion: "Brigada de agua potable con camión cisterna.",
  categorias: ["AGUA_POTABLE"],
  zonas: [{ cod: "05001", label: "Medellín — Antioquia" }],
  acuerdo: true,
};

describe("validarPaso", () => {
  it("paso 1 vacío marca los cinco campos", () => {
    expect(Object.keys(validarPaso(1, DATOS_INICIALES)).sort()).toEqual(
      ["contactoNombre", "descripcion", "email", "nombre", "password"],
    );
  });

  it("paso 1 válido no tiene errores y no exige nada de los pasos 2 y 3", () => {
    expect(validarPaso(1, { ...DATOS_INICIALES, ...valido, categorias: [], acuerdo: false })).toEqual({});
  });

  it("la contraseña con espacios al borde cuenta completa (no se recorta)", () => {
    const d = { ...valido, password: "        " }; // 8 espacios: longitud válida
    expect(validarPaso(1, d).password).toBeUndefined();
  });

  it("rechaza contraseña corta y larga con mensaje distinto", () => {
    expect(validarPaso(1, { ...valido, password: "corta" }).password).toMatch(/al menos 8/);
    expect(validarPaso(1, { ...valido, password: "x".repeat(LIMITES.passwordMax + 1) }).password).toMatch(/no puede superar/);
  });

  it("correo sin dominio es inválido", () => {
    expect(validarPaso(1, { ...valido, email: "ana@manos" }).email).toBeDefined();
  });

  it("paso 2 exige al menos una categoría; las zonas son opcionales", () => {
    expect(validarPaso(2, { ...valido, categorias: [] }).categorias).toBeDefined();
    expect(validarPaso(2, { ...valido, zonas: [] })).toEqual({});
  });

  it("paso 3 exige el acuerdo", () => {
    expect(validarPaso(3, { ...valido, acuerdo: false }).acuerdo).toBeDefined();
    expect(validarPaso(3, valido)).toEqual({});
  });
});

describe("primerPasoInvalido", () => {
  it("null si todo es válido", () => expect(primerPasoInvalido(valido)).toBeNull());
  it("devuelve el primer paso con errores, en orden", () => {
    expect(primerPasoInvalido({ ...valido, categorias: [], acuerdo: false })?.paso).toBe(2);
    expect(primerPasoInvalido({ ...valido, nombre: "", acuerdo: false })?.paso).toBe(1);
    expect(primerPasoInvalido({ ...valido, acuerdo: false })?.paso).toBe(3);
  });
});

describe("coherencia con el contrato del servidor", () => {
  it("las categorías de la UI son exactamente las del schema", () => {
    expect(CATEGORIAS.map((c) => c.valor).sort()).toEqual([...CATEGORIAS_NECESIDAD].sort());
  });

  it("un formulario que pasa los 3 pasos produce un payload que el schema acepta", () => {
    expect(primerPasoInvalido(valido)).toBeNull();
    expect(registroOrgSchema.safeParse(aPayload(valido)).success).toBe(true);
  });

  it("lo que la UI rechaza por límite, el schema también lo rechaza", () => {
    const casos: Partial<DatosRegistro>[] = [
      { nombre: "ab" },
      { contactoNombre: "a" },
      { password: "1234567" },
      { descripcion: "corta" },
    ];
    for (const c of casos) {
      const d = { ...valido, ...c };
      expect(Object.keys(validarPaso(1, d)).length, JSON.stringify(c)).toBeGreaterThan(0);
      expect(registroOrgSchema.safeParse(aPayload(d)).success, JSON.stringify(c)).toBe(false);
    }
  });

  it("cada campo del formulario tiene paso asignado", () => {
    expect(Object.keys(PASO_DE_CAMPO).sort()).toEqual(Object.keys(DATOS_INICIALES).sort());
  });
});

describe("aPayload", () => {
  it("recorta textos, conserva la contraseña tal cual y manda solo códigos DANE", () => {
    const p = aPayload({ ...valido, nombre: "  Colectivo Manos ", email: " ana@manos.org ", password: " con espacios " });
    expect(p.nombre).toBe("Colectivo Manos");
    expect(p.email).toBe("ana@manos.org");
    expect(p.password).toBe(" con espacios ");
    expect(p.zonaCobertura).toEqual(["05001"]);
  });
});

describe("estado entre pasos (no se pierde)", () => {
  it("alternarCategoria agrega y quita sin mutar", () => {
    const a = ["MEDICO"];
    const b = alternarCategoria(a, "AGUA_POTABLE");
    expect(b).toEqual(["MEDICO", "AGUA_POTABLE"]);
    expect(a).toEqual(["MEDICO"]);
    expect(alternarCategoria(b, "MEDICO")).toEqual(["AGUA_POTABLE"]);
  });

  it("agregarZona ignora desconocidas y duplicadas", () => {
    const mapa = new Map([["Medellín — Antioquia", "05001"]]);
    const una = agregarZona([], "Medellín — Antioquia", mapa);
    expect(una).toEqual([{ cod: "05001", label: "Medellín — Antioquia" }]);
    expect(agregarZona(una, "Medellín — Antioquia", mapa)).toEqual(una);
    expect(agregarZona(una, "Inventado", mapa)).toEqual(una);
  });
});

describe("interpretarRespuesta", () => {
  it("201 es ok", () => expect(interpretarRespuesta(201, { data: {} })).toEqual({ tipo: "ok" }));

  it("409 EMAIL_EN_USO lleva al paso 1 con el error en el campo correo", () => {
    const r = interpretarRespuesta(409, { error: "Ya existe una cuenta con ese correo.", codigo: "EMAIL_EN_USO" });
    expect(r).toMatchObject({ tipo: "campos", paso: 1, errores: { email: MENSAJE_EMAIL_EN_USO } });
  });

  it("400 con errores por campo se mapea y salta al paso más temprano afectado", () => {
    const r = interpretarRespuesta(400, {
      error: "Datos inválidos",
      errores: [
        { campo: "acuerdoDatos", mensaje: "Debes aceptar el tratamiento de datos" },
        { campo: "categorias", mensaje: "Elige al menos una categoría" },
      ],
    });
    expect(r).toMatchObject({ tipo: "campos", paso: 2 });
    if (r.tipo === "campos") {
      expect(r.errores.acuerdo).toBeDefined();
      expect(r.errores.categorias).toBeDefined();
    }
  });

  it("un issue de array (zonaCobertura.3) cae en el campo zonas", () => {
    const r = interpretarRespuesta(400, { errores: [{ campo: "zonaCobertura.3", mensaje: "inválido" }] });
    expect(r).toMatchObject({ tipo: "campos", paso: 2, errores: { zonas: "inválido" } });
  });

  it("400 con campos que no conoce cae en mensaje general, sin perder nada", () => {
    const r = interpretarRespuesta(400, { errores: [{ campo: "raro", mensaje: "x" }] });
    expect(r.tipo).toBe("general");
  });

  it("429 explica que hay que esperar y que los datos siguen ahí", () => {
    const r = interpretarRespuesta(429, { error: "Demasiados intentos. Intenta más tarde." });
    expect(r).toMatchObject({ tipo: "general" });
    if (r.tipo === "general") expect(r.mensaje).toMatch(/datos siguen aquí/);
  });

  it("500 y cuerpos ilegibles dan un mensaje general honesto, nunca lanzan", () => {
    for (const cuerpo of [null, undefined, "texto", 42, { error: 7 }]) {
      const r = interpretarRespuesta(500, cuerpo);
      expect(r.tipo).toBe("general");
    }
  });
});
