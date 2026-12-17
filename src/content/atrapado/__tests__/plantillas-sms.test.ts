import { describe, expect, it } from "vitest";
import { FRASES_PROHIBIDAS } from "@/content/guias/tipos";
import { codificarPlusCode } from "@/lib/pluscode";
import {
  AVISO_ABRIR_MENSAJES,
  ESTADOS_SMS,
  LIMITE_SMS_GSM7,
  aAsciiSeguro,
  armarSmsAlguienAtrapado,
  armarSmsAtrapado,
  esGsm7,
  longitudGsm7,
  type DatosSms,
} from "../plantillas-sms";

/** Peor caso: nombre larguísimo con tildes y eñes, referencia larga, Plus Code, 2 dígitos, teléfono internacional. */
const PEOR_CASO: DatosSms = {
  plusCode: codificarPlusCode(4.711, -74.0721),
  radioM: 9999,
  municipio: "San Sebastián de Mariquita de la Peña y Ñandú del Valle Ubaté",
  referencia: "Edificio Ñuñoa piso 12, frente a la panadería «La Esquina», cerca del colegio y del río",
  personas: 99,
  heridos: "no-se",
  telefono: "+573001234567",
  hora: "10:42",
  numeroEmergencia: "123",
};

const FORMAS = [armarSmsAtrapado, armarSmsAlguienAtrapado];

describe("plantillas de SMS", () => {
  it("el peor caso cabe en 160 y es GSM-7 (las dos plantillas)", () => {
    for (const f of FORMAS) {
      const t = f(PEOR_CASO);
      expect(longitudGsm7(t), t).toBeLessThanOrEqual(LIMITE_SMS_GSM7);
      expect(esGsm7(t), t).toBe(true);
    }
  });

  it("la ubicación y el teléfono nunca se pierden por recortar lo opcional", () => {
    const t = armarSmsAtrapado(PEOR_CASO);
    expect(t).toContain(PEOR_CASO.plusCode!);
    expect(t).toContain("+573001234567");
    expect(armarSmsAlguienAtrapado(PEOR_CASO)).toContain(PEOR_CASO.plusCode!);
  });

  it("sin GPS dice 'SIN GPS' y usa la referencia; sin nada, igual sale algo válido", () => {
    expect(armarSmsAtrapado({ referencia: "junto a la iglesia" })).toBe("ATRAPADO/A. SIN GPS. junto a la iglesia.");
    expect(armarSmsAtrapado({})).toBe("ATRAPADO/A. SIN GPS.");
  });

  it("el ejemplo de 09 §6.5 sale como se diseñó", () => {
    expect(
      armarSmsAtrapado({ plusCode: "8FVC9G8F+6X", radioM: 25, municipio: "Cali", personas: 2, heridos: "si", telefono: "3001234567" }),
    ).toBe("ATRAPADO/A. 8FVC9G8F+6X (+-25m). Tel 3001234567. Cali. 2 pers, Heridos: si.");
  });

  it("el modo 'alguien' usa el número local que le dan, o 'emergencias' si no hay", () => {
    expect(armarSmsAlguienAtrapado({ plusCode: "8FVC9G8F+6X", numeroEmergencia: "123" })).toContain("Llame al 123.");
    expect(armarSmsAlguienAtrapado({ plusCode: "8FVC9G8F+6X" })).toContain("Llame a emergencias.");
  });

  it("combinaciones aleatorias: siempre <=160, GSM-7 y sin frases prohibidas", () => {
    const nombres = ["Cali", "Belén de los Andaquíes", "Peñol", "Ñ".repeat(80), "", "A\u0301é\u00fc|^{}\\~€[]", "😀 emoji"];
    let semilla = 7;
    const rnd = () => ((semilla = (semilla * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    for (let i = 0; i < 400; i++) {
      const d: DatosSms = {
        plusCode: rnd() > 0.3 ? codificarPlusCode(rnd() * 12 - 4, -80 + rnd() * 12) : undefined,
        radioM: rnd() > 0.5 ? Math.floor(rnd() * 100000) : undefined,
        municipio: nombres[Math.floor(rnd() * nombres.length)],
        referencia: "x".repeat(Math.floor(rnd() * 200)),
        personas: rnd() > 0.5 ? (rnd() > 0.5 ? "5+" : Math.floor(rnd() * 500)) : undefined,
        heridos: rnd() > 0.5 ? "si" : undefined,
        telefono: rnd() > 0.5 ? "+57 (300) 123-4567 ext 99999999" : undefined,
        hora: rnd() > 0.5 ? "23:59" : "x",
      };
      for (const f of FORMAS) {
        const t = f(d);
        expect(longitudGsm7(t), t).toBeLessThanOrEqual(LIMITE_SMS_GSM7);
        expect(esGsm7(t), t).toBe(true);
        for (const { patron } of FRASES_PROHIBIDAS) expect(patron.test(t), t).toBe(false);
        expect(t).not.toMatch(/enviado|en camino|rescat/i);
      }
    }
  });

  it("el detector de GSM-7 SÍ falla ante tildes, emojis y símbolos de extensión pasados de largo", () => {
    expect(esGsm7("camión")).toBe(false);
    expect(esGsm7("😀")).toBe(false);
    expect(longitudGsm7("{}")).toBe(4);
    expect(aAsciiSeguro("Peñol {x} ó")).toBe("Penol x o");
  });
});

describe("textos fijos del envío", () => {
  it("'Enviado' no existe como estado", () => {
    expect(ESTADOS_SMS).toEqual(["Abre tu mensaje", "Sin enviar"]);
    expect(AVISO_ABRIR_MENSAJES).toMatch(/Puente no envía nada por ti/);
  });
});
