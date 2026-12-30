import { describe, it, expect } from "vitest";
import {
  problemasDeSolicitudDemo,
  MENSAJE_DATOS_EN_DEMO,
  MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO,
} from "../demo";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import type { EntradaSolicitud } from "../schema";

const base: EntradaSolicitud = {
  texto: "Necesitamos agua potable, somos 5 personas y 3 niños",
  codMpio: "66001",
  viaIntake: "TERCERO",
  canal: "WEB",
  consentimiento: false,
};
const con = (cambio: Partial<EntradaSolicitud>): EntradaSolicitud => ({ ...base, ...cambio });
const campos = (i: EntradaSolicitud) => problemasDeSolicitudDemo(i).map((p) => p.campo);

describe("problemasDeSolicitudDemo", () => {
  it("admite texto y municipio sin datos personales", () => {
    expect(problemasDeSolicitudDemo(base)).toEqual([]);
  });

  it("admite contacto vacío (el formulario puede mandar cadenas vacías)", () => {
    expect(problemasDeSolicitudDemo(con({ contacto: { nombre: "", telefono: "", direccionExacta: "" } }))).toEqual([]);
  });

  it.each([
    ["nombre", { contacto: { nombre: "Ana" } }, "contacto.nombre"],
    ["teléfono", { contacto: { telefono: "3001234567" } }, "contacto.telefono"],
    ["dirección", { contacto: { direccionExacta: "algún lugar" } }, "contacto.direccionExacta"],
    ["latitud", { latExacta: 4.8, lngExacta: -75.7 }, "latExacta"],
  ])("rechaza %s estructurado", (_n, cambio, campo) => {
    expect(campos(con(cambio as Partial<EntradaSolicitud>))).toContain(campo);
  });

  it.each([
    "llámame al 300 123 4567",
    "mi número es 300 - 123 - 4567",
    "mi cel es 3001234567",
    "+57 300-123-4567",
    "escribe al 300.123.4567",
    "cédula 1.234.567.890",
    "CC 10234567",
    "fijo 606 3331122",
  ])("rechaza teléfono o cédula en el texto: %s", (texto) => {
    expect(campos(con({ texto: `Necesitamos ayuda, ${texto}` }))).toContain("texto");
  });

  it.each(["ana.perez@correo.com", "escríbanme a x@y.co"])("rechaza correo: %s", (texto) => {
    expect(campos(con({ texto }))).toContain("texto");
  });

  it.each(["vivo en la calle 12 con carrera 7", "cra. 45 # 12-34", "kr 9 casa 3", "Cll 5 #3-2", "barrio x # 4"])(
    "rechaza dirección: %s",
    (texto) => {
      expect(campos(con({ texto: `Ayuda: ${texto}` }))).toContain("texto");
    },
  );

  it("NO da falsos positivos con cifras de personas ni con 'calle' sin número", () => {
    expect(problemasDeSolicitudDemo(con({ texto: "Somos 12 personas, 3 niños y 2 adultos mayores; la calle está inundada" }))).toEqual([]);
    expect(problemasDeSolicitudDemo(con({ texto: "El puente de la carrera está caído, llevamos 48 horas sin agua" }))).toEqual([]);
  });

  it("revisa también ubicacionTexto", () => {
    expect(campos(con({ ubicacionTexto: "calle 10 # 5-20" }))).toContain("ubicacionTexto");
  });

  it("los problemas nunca incluyen el valor recibido (no filtrar PII a respuesta ni logs)", () => {
    const secreto = "3001234567";
    const json = JSON.stringify(problemasDeSolicitudDemo(con({ texto: `llama ${secreto}`, contacto: { telefono: secreto } })));
    expect(json).not.toContain(secreto);
  });
});

describe("mensajes de demo visibles fuera de Colombia", () => {
  // El servidor no sabe el país: 123 solo es el número local en Colombia (invariantes 2 y 4).
  it.each([
    ["datos personales", MENSAJE_DATOS_EN_DEMO],
    ["solicitud no disponible", MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO],
  ])("%s: no lleva el literal 123 y remite al número local", (_n, mensaje) => {
    expect(mensaje).not.toMatch(/\b(123|911|112)\b/);
    expect(mensaje).toMatch(/número local de emergencias/);
  });

  it("la solicitud no disponible dice explícitamente que NO se registró", () => {
    expect(MENSAJE_SOLICITUD_NO_DISPONIBLE_EN_DEMO).toContain(TEXTO_NO_REGISTRADA);
  });
});
