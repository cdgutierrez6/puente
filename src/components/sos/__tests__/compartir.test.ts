import { describe, expect, it } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { componerMensajeCompartir, enlaceSms, enlaceWhatsApp, paisDesdeParametro } from "../compartir";

describe("mensaje para compartir", () => {
  it("con ubicación lleva el código, el margen y el número", () => {
    const m = componerMensajeCompartir({ plusCode: "8FVC9G8F+6X", radioM: 30, numeroEmergencia: "123" });
    expect(m).toContain("8FVC9G8F+6X");
    expect(m).toContain("30 metros");
    expect(m).toContain("123");
  });

  it("sin ubicación lo dice y no inventa un código", () => {
    const m = componerMensajeCompartir({ plusCode: null, radioM: null, numeroEmergencia: "123" });
    expect(m).toContain("No pude obtener mi ubicación");
    expect(m).not.toMatch(/\+/);
  });

  it("no promete rescate ni usa jerga", () => {
    for (const d of [
      { plusCode: "8FVC9G8F+6X", radioM: 30, numeroEmergencia: "123" },
      { plusCode: null, radioM: null, numeroEmergencia: "112" },
    ]) {
      expect(encontrarJerga(componerMensajeCompartir(d))).toEqual([]);
    }
  });

  it("codifica el texto en los enlaces (el '+' del código no se pierde)", () => {
    expect(enlaceSms("a+b c")).toBe("sms:?&body=a%2Bb%20c");
    expect(enlaceWhatsApp("a+b c")).toBe("https://wa.me/?text=a%2Bb%20c");
  });
});

describe("paisDesdeParametro", () => {
  it.each([
    [undefined, "CO"],
    ["", "CO"],
    ["mx", "MX"],
    [["ec", "pe"], "EC"],
    ["COL", "CO"],
    ["<script>", "CO"],
    ["1a", "CO"],
  ])("%j -> %s", (entrada, esperado) => {
    expect(paisDesdeParametro(entrada as string | string[] | undefined)).toBe(esperado);
  });
});
