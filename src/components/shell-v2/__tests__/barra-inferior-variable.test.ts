import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { VARIABLE_ALTO_BARRA } from "@/components/shell-v2/BarraInferior";

const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");

/**
 * El pie sticky del asistente de /solicitar debe quedar ENCIMA de la barra inferior móvil (si no, su
 * botón principal queda tapado: medido a 375x812 y 320x568). Lo une una variable CSS; si el nombre
 * cambia en un solo lado, el pie vuelve a pegarse a bottom:0 sin ningún error visible. El E2E
 * `chrome-movil.spec.ts` lo mide en un navegador; este test lo atrapa antes, sin navegador.
 */
describe("variable del alto de la barra inferior", () => {
  it("el asistente la lee con el mismo nombre que BarraInferior la escribe", () => {
    expect(leer("src/components/solicitar-v2/WizardSolicitud.tsx")).toContain(`bottom-[var(${VARIABLE_ALTO_BARRA},0px)]`);
  });

  it("BarraInferior la fija y la retira al desmontarse", () => {
    const fuente = leer("src/components/shell-v2/BarraInferior.tsx");
    expect(fuente).toContain("setProperty(VARIABLE_ALTO_BARRA");
    expect(fuente).toContain("removeProperty(VARIABLE_ALTO_BARRA)");
  });
});
