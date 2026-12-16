import { describe, expect, it } from "vitest";
import { CARPETAS_V2 } from "./superficies";
import { archivosFuente, auditarRojo, esRojo, leer, relativa, tokensDeBloque, cuerpoDeBloque, RAIZ } from "./utiles";
import { join } from "node:path";

/**
 * INVARIANTE (informe 10, hallazgo H1): el rojo significa "riesgo para la vida" y nada más.
 * Si el rojo decora (marca, botones normales, avisos), el SOS deja de destacar justo cuando
 * más hace falta. Dos reglas: (1) en componentes v2 no hay rojo de paleta ni hex rojo suelto;
 * (2) el token `emergencia` solo lo usan los archivos de esta lista blanca.
 */

/**
 * Archivos v2 que PUEDEN usar el token emergencia, y por qué. Añadir uno aquí es una decisión
 * de diseño que se justifica en la revisión, no un trámite.
 */
export const PUEDEN_USAR_EMERGENCIA: Readonly<Record<string, string>> = {
  "src/components/ui/Boton.tsx": "variante `emergencia`: el botón del SOS/123",
  "src/components/ui/Aviso.tsx": "variantes `emergencia` y `error` (error crítico)",
  "src/components/ui/Campo.tsx": "borde de campo con error de validación",
  "src/components/shell-v2/BarraEmergencia.tsx": "barra del 123 siempre visible",
  "src/components/solicitar-v2/AvisoPeligro.tsx": "aviso 'Si hay peligro ahora' con el número local: es riesgo para la vida",
};

const archivos = CARPETAS_V2.flatMap(archivosFuente);

describe("rojo solo en emergencia (componentes v2)", () => {
  it("revisa componentes reales", () => {
    expect(archivos.length).toBeGreaterThan(5);
  });

  it.each(archivos.map((a) => [relativa(a), a]))("%s respeta el uso del rojo", (nombre, ruta) => {
    expect(auditarRojo(nombre, leer(ruta), nombre in PUEDEN_USAR_EMERGENCIA)).toEqual([]);
  });

  it("la lista blanca no tiene archivos inexistentes ni obsoletos (salvo los de T1.3 aún por llegar)", () => {
    const existentes = new Set(archivos.map(relativa));
    const huerfanos = Object.keys(PUEDEN_USAR_EMERGENCIA).filter((r) => !existentes.has(r) && !r.includes("shell-v2"));
    expect(huerfanos).toEqual([]);
  });

  // Casos negativos: cada regla debe saltar con su propia violación.
  it("NEGATIVO: rojo de paleta Tailwind", () => {
    expect(auditarRojo("X.tsx", `<div className="bg-red-600 text-white" />`, false)).not.toEqual([]);
  });

  it("NEGATIVO: el token de marca v1 (rojo) no puede ser la marca de la v2", () => {
    expect(auditarRojo("X.tsx", `<a className="text-marca" />`, false)).not.toEqual([]);
  });

  it("NEGATIVO: hex rojo suelto, aunque no sea del Tailwind", () => {
    expect(auditarRojo("X.tsx", `const c = "#d92d20";`, true)).not.toEqual([]);
  });

  it("NEGATIVO: una Ficha decorativa no puede pintarse con el token emergencia", () => {
    const decorativa = `<div className="border-[var(--color-emergencia,#b42318)]" />`;
    expect(auditarRojo("Ficha.tsx", decorativa, false)).not.toEqual([]);
  });

  it("el mismo código SÍ pasa en un archivo autorizado, y el fallback del token no cuenta como rojo suelto", () => {
    const boton = `<button className="bg-[var(--color-emergencia,#b42318)] text-white" />`;
    expect(auditarRojo("Boton.tsx", boton, true)).toEqual([]);
  });

  it("ignora el rojo mencionado en comentarios", () => {
    expect(auditarRojo("X.tsx", `// antes usaba bg-red-600 (#b42318)\nconst a = 1;`, false)).toEqual([]);
  });
});

describe("la marca v2 no es roja (globals.css)", () => {
  const css = leer(join(RAIZ, "src/app/globals.css"));
  const base = tokensDeBloque(cuerpoDeBloque(css, "@theme static"));

  it("accion es azul-verdosa y emergencia SÍ es roja (control positivo del detector)", () => {
    expect(esRojo(base["--color-accion"])).toBe(false);
    expect(esRojo(base["--color-emergencia"])).toBe(true);
  });

  it("NEGATIVO: una marca roja se detecta como roja", () => {
    expect(esRojo("#b91c1c")).toBe(true); // la marca v1
    expect(esRojo("#0b5563")).toBe(false);
  });
});
