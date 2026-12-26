import { describe, expect, it } from "vitest";
import { detectarDatosPersonales } from "../lib/privacidad.mjs";

describe("detectarDatosPersonales", () => {
  it("detecta correos y no repite el dato completo en el mensaje", () => {
    const h = detectarDatosPersonales("Contacto: maria.perez@ejemplo.org");
    expect(h).toHaveLength(1);
    expect(h[0]).not.toContain("maria.perez");
  });

  it("detecta celulares colombianos con y sin +57 y separadores", () => {
    for (const t of ["3001234567", "300 123 4567", "+57 300 123 4567", "57-310-555-1234", "Llámame al 311.222.3333"]) {
      expect(detectarDatosPersonales(t), t).toHaveLength(1);
    }
  });

  it("no confunde los números de emergencia ni cifras con teléfonos", () => {
    for (const t of ["Llama al 123", "Bomberos 119, Cruz Roja 132, Defensa Civil 144", "Cuesta 123.000 pesos", "Hay 3.000 pruebas", "Zona 3 de 5"]) {
      expect(detectarDatosPersonales(t), t).toEqual([]);
    }
  });

  it("respeta la lista de correos permitidos (sin distinguir mayúsculas)", () => {
    expect(detectarDatosPersonales("hola@proyecto.org", { correosPermitidos: ["Hola@Proyecto.org"] })).toEqual([]);
  });

  it("un correo enmascarado ya no cuenta", () => {
    expect(detectarDatosPersonales("Correo: ••••••••")).toEqual([]);
  });
});
