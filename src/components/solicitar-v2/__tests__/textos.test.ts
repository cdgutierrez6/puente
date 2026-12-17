import { describe, expect, it } from "vitest";
import { encontrarJerga } from "../../../content/glosario";
import { TEXTO_FUERA_DE_COLOMBIA_WIZARD, TEXTO_DEMO, todosLosTextosDelWizard } from "../textos";
import { TEXTO_NO_REGISTRADA } from "../../../content/solicitud-no-registrada";
import { FICHA_POR_CATEGORIA, FICHA_VULNERABILIDAD } from "../respuestas";

const TODO = [TEXTO_NO_REGISTRADA, ...todosLosTextosDelWizard(), ...Object.values(FICHA_POR_CATEGORIA).map((f) => f.etiqueta), ...FICHA_VULNERABILIDAD.map((f) => f.etiqueta)];

describe("copy del asistente", () => {
  it("hay texto que revisar", () => expect(TODO.length).toBeGreaterThan(40));
  it("INVARIANTE 6: ninguna cadena tiene jerga ni promesas del glosario", () => {
    for (const t of TODO) expect(encontrarJerga(t), t).toEqual([]);
  });
  it("INVARIANTE 3: nada de patrocinio ni donaciones", () => {
    for (const t of TODO) expect(t, t).not.toMatch(/patrocin|sponsor|donar|donaci|apoya a puente|apoyar a puente/i);
  });
  it("INVARIANTE 2: ninguna cadena promete rescate, tiempos ni usa 'botón de pánico'", () => {
    for (const t of TODO) {
      expect(t, t).not.toMatch(/p[aá]nico|llegar[aá]n|rescatar[eé]mos|en minutos|enseguida|de inmediato/i);
    }
  });
  it("INVARIANTE 4: fuera de Colombia dice explícitamente que NO se registró", () => {
    expect(TEXTO_NO_REGISTRADA).toMatch(/no registr/i);
    // La frase ya no se copia aquí: una sola fuente en content/ (ver solicitud-no-registrada.test.ts).
    expect(Object.keys(TEXTO_FUERA_DE_COLOMBIA_WIZARD)).not.toContain("noRegistrada");
  });
  it("INVARIANTE 1: la pantalla demo dice que no se guardó nada", () => {
    expect(TEXTO_DEMO.nadaSeGuardo).toMatch(/No se guard/);
  });
});
