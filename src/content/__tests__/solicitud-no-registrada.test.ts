import { describe, expect, it } from "vitest";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "../../test/invariantes/repo";
import { join } from "node:path";
import { TEXTO_NO_REGISTRADA } from "../solicitud-no-registrada";

const ARCHIVO_FUENTE = "src/content/solicitud-no-registrada.ts";

const produccion = () =>
  listarArchivos(join(RAIZ, "src"), (r) => /\.tsx?$/.test(r) && !/(^|[\\/])__tests__[\\/]/.test(r) && !/\.test\.tsx?$/.test(r));

/**
 * La frase "no se registró nada" ya divergió una vez en tres copias. Se detecta la FRASE completa
 * (con espacios flexibles) y las variantes que ya existieron, no la palabra suelta "registr", que
 * aparece legítimamente en "registro de organizaciones".
 */
const COPIAS_PROHIBIDAS = [
  /aqu[ií]\s+no\s+se\s+crea\s+ning[uú]n\s+caso/i,
  /NO\s+fue\s+registrada\s+en\s+Puente/,
  /Puente\s+no\s+registr[oó]\s+ninguna\s+solicitud/i,
];

describe("la frase 'no se registró nada' tiene UNA sola fuente", () => {
  it("la fuente dice explícitamente que no se registró y que no se crea ningún caso (invariante 4)", () => {
    expect(TEXTO_NO_REGISTRADA).toMatch(/no registr/i);
    expect(TEXTO_NO_REGISTRADA).toMatch(/ning[uú]n caso/);
  });

  it("conserva el énfasis en NO (una persona en peligro debe leer sin duda que nada quedó registrado)", () => {
    expect(TEXTO_NO_REGISTRADA).toBe("Puente no registró ninguna solicitud: aquí NO se crea ningún caso.");
  });

  it("el escaneo ve código de producción (el test no es vacuo)", () => {
    expect(produccion().length).toBeGreaterThan(100);
  });

  it("ningún archivo de producción, salvo la fuente, escribe la frase a mano", () => {
    const copias: string[] = [];
    for (const archivo of produccion()) {
      const ruta = aRutaRelativa(archivo);
      if (ruta === ARCHIVO_FUENTE) continue;
      const fuente = leer(archivo);
      for (const patron of COPIAS_PROHIBIDAS) if (patron.test(fuente)) copias.push(`${ruta} ~ ${patron}`);
    }
    // Si falla: importa TEXTO_NO_REGISTRADA de "@/content/solicitud-no-registrada" en vez de copiar el texto.
    expect(copias).toEqual([]);
  });

  it("el detector sí atrapa una copia (no es un test que nunca falla)", () => {
    const copia = 'noRegistrada: "Tu solicitud NO fue registrada en Puente: aquí no se crea ningún caso."';
    expect(COPIAS_PROHIBIDAS.some((p) => p.test(copia))).toBe(true);
  });
});
