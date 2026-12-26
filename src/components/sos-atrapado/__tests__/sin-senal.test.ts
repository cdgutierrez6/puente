import { describe, expect, it } from "vitest";
import { necesitaRed } from "@/components/sos/AvisoSinConexion";
import { hrefConPaisDelShell, numerosDelShellPara } from "@/components/shell-v2/numero-del-shell";
import { esDeOtroDepartamento } from "@/components/solicitar/municipios";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { elegirDatos } from "../PantallaDictar";
import { prepararGuiaAtrapado, type ClaveVista } from "../guia-atrapado";

describe("sin señal", () => {
  it("lo que abre en la misma página no se retiene; otra página, propia o ajena, sí", () => {
    expect(necesitaRed("/sos/atrapado/dictar", true)).toBe(false);
    expect(necesitaRed("/sos/atrapado/dictar")).toBe(true);
    expect(necesitaRed("https://github.com/x")).toBe(true);
    expect(necesitaRed("//github.com/x")).toBe(true);
    for (const h of ["tel:123", "sms:?body=x", "#fuera-de-colombia"]) expect(necesitaRed(h)).toBe(false);
  });
});

describe("«Haz esto ahora» fuera de la guía de sismos", () => {
  const guia = prepararGuiaAtrapado({ pais: "CO", idioma: "es", hoy: "2026-12-26" }, resolverNumerosEmergencia("CO"));

  it("no muestra consejos de sismo: solo llamar y decir dónde estás", () => {
    expect(guia.lineaLlamar).toBe("Llama al 123 y di dónde estás.");
    const sinTarjeta: ClaveVista[] = ["agua", "lodo-nieve", "vehiculo", "vehiculo/en-el-agua"];
    for (const clave of sinTarjeta) expect(guia.vistas[clave].mostrarTarjeta, clave).toBe(false);
    expect(guia).not.toHaveProperty("lineasGenerales");
  });
});

describe("letra grande", () => {
  const enlace = { referencia: "del enlace" };
  const propios = { referencia: "lo que llené" };

  it("dentro de la página manda lo propio; abierta por su dirección, el enlace", () => {
    expect(elegirDatos(enlace, propios, true)).toEqual({ datos: propios, delEnlace: false });
    expect(elegirDatos(enlace, propios, false)).toEqual({ datos: enlace, delEnlace: true });
    expect(elegirDatos(enlace, {}, true)).toEqual({ datos: enlace, delEnlace: true });
    expect(elegirDatos({}, {}, true)).toBeNull();
  });
});

describe("filtro por departamento", () => {
  const municipios = [
    { codDane: "54001", nombre: "Cúcuta", depto: "NORTE DE SANTANDER" },
    { codDane: "76001", nombre: "Cali", depto: "VALLE DEL CAUCA" },
  ];

  it("no confunde departamentos cuyo nombre termina igual", () => {
    expect(esDeOtroDepartamento(municipios, "54001", "SANTANDER")).toBe(true);
    expect(esDeOtroDepartamento(municipios, "76001", "CAUCA")).toBe(true);
    expect(esDeOtroDepartamento(municipios, "76001", "VALLE DEL CAUCA")).toBe(false);
  });
});

describe("el país se conserva al navegar", () => {
  it("solo entre rutas que lo honran y nunca con Colombia", () => {
    expect(hrefConPaisDelShell("/sos", "/solicitar", "VE")).toBe("/sos?pais=VE");
    expect(hrefConPaisDelShell("/sos", "/solicitar", null)).toBe("/sos");
    expect(hrefConPaisDelShell("/mapa", "/solicitar", "VE")).toBe("/mapa");
    expect(hrefConPaisDelShell("/sos", "/mapa", "VE")).toBe("/sos");
  });
});

describe("números del shell", () => {
  it("sin certeza del número local ofrece los de respaldo, nunca el 123", () => {
    expect(numerosDelShellPara("/solicitar", "MX")).toEqual(["112", "911"]);
    expect(numerosDelShellPara("/solicitar", "CO")).toEqual(["123"]);
    expect(numerosDelShellPara("/solicitar", null)).toEqual(["123"]);
  });
});
