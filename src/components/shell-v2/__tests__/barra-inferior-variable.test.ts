import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { VARIABLE_ALTO_BARRA } from "@/components/shell-v2/BarraInferior";

const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), "utf8");

/**
 * El pie del asistente de /solicitar va en el flujo (fijo tapaba opciones y la alerta de llamada), pero al
 * llevar el foco o el scroll a uno de sus botones estos no deben quedar bajo la barra inferior móvil. Lo une
 * una variable CSS; si el nombre cambia en un solo lado se pierde el margen sin ningún error visible.
 */
describe("variable del alto de la barra inferior", () => {
  it("el asistente la lee con el mismo nombre que BarraInferior la escribe, y no fija su pie", () => {
    const fuente = leer("src/components/solicitar-v2/WizardSolicitud.tsx");
    expect(fuente).toContain(`scroll-mb-[var(${VARIABLE_ALTO_BARRA},0px)]`);
    expect(fuente).not.toContain("sticky");
  });

  it("BarraInferior la fija y la retira al desmontarse", () => {
    const fuente = leer("src/components/shell-v2/BarraInferior.tsx");
    expect(fuente).toContain("setProperty(VARIABLE_ALTO_BARRA");
    expect(fuente).toContain("removeProperty(VARIABLE_ALTO_BARRA)");
  });
});
