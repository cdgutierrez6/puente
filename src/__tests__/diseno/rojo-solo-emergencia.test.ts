import { describe, expect, it } from "vitest";
import { CARPETAS_V2 } from "./superficies";
import { archivosFuente, auditarRojo, esRojo, leer, relativa, tokensDeBloque, cuerpoDeBloque, RAIZ } from "./utiles";
import { join } from "node:path";

const VALOR_TOKEN_EMERGENCIA = tokensDeBloque(cuerpoDeBloque(leer(join(RAIZ, "src/app/globals.css")), "@theme static"))["--color-emergencia"];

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
  "src/components/sos/LineaEmergencia.tsx": "botón de la llamada principal al número local de emergencia",
  "src/components/sos-atrapado/LlamarPrimero.tsx": "botón de la llamada al número local de emergencia en /sos/atrapado (misma función que LineaEmergencia)",
  "src/components/lugar/ComboboxLugar.tsx": "borde de campo con error de validación (igual que Campo.tsx)",
  "src/components/lugar/SelectNativoLugar.tsx": "borde de campo con error de validación (igual que Campo.tsx)",
  "src/components/solicitar-v2/AvisoPeligro.tsx": "aviso 'Si hay peligro ahora' con el número local: es riesgo para la vida",
};

/**
 * Archivos que pueden llevar el rojo de emergencia como hex SUELTO porque no pueden leer
 * variables CSS (un SVG que se descarga como imagen). Solo vale el valor exacto del token, y un
 * test de abajo lo ata a globals.css: si el token cambia y el SVG no, la build se pone roja.
 */
export const LITERAL_EMERGENCIA_PERMITIDO: Readonly<Record<string, string>> = {
  "src/components/prepara/tarjeta-svg.ts": "franja del 123 de la tarjeta descargable (SVG autónomo, sin CSS)",
};

const archivos = CARPETAS_V2.flatMap(archivosFuente);

describe("rojo solo en emergencia (componentes v2)", () => {
  it("revisa componentes reales", () => {
    expect(archivos.length).toBeGreaterThan(5);
  });

  it.each(archivos.map((a) => [relativa(a), a]))("%s respeta el uso del rojo", (nombre, ruta) => {
    const literales = nombre in LITERAL_EMERGENCIA_PERMITIDO ? [VALOR_TOKEN_EMERGENCIA] : [];
    expect(auditarRojo(nombre, leer(ruta), nombre in PUEDEN_USAR_EMERGENCIA, literales)).toEqual([]);
  });

  it("los literales permitidos existen y de verdad llevan ese rojo (la excepción no se pudre)", () => {
    for (const ruta of Object.keys(LITERAL_EMERGENCIA_PERMITIDO)) {
      expect(leer(join(RAIZ, ruta)).toLowerCase(), ruta).toContain(VALOR_TOKEN_EMERGENCIA);
    }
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

  // Formatos que antes se escapaban: #fff/#c00 cortos, rgb() y hsl().
  it.each([
    ["#c00", true],
    ["#f00", true],
    ["#fff", false],
    ["#000", false],
    ["rgb(220, 38, 38)", true],
    ["rgb(220 38 38 / 0.5)", true],
    ["rgba(0, 0, 0, 0.4)", false],
    ["rgb(11, 85, 99)", false],
    ["hsl(0, 80%, 45%)", true],
    ["hsl(5 70% 40%)", true],
    ["hsl(190 80% 20%)", false],
    ["hsla(355, 90%, 50%, 0.8)", true],
  ])("esRojo(%s) = %s", (color, esperado) => {
    expect(esRojo(color)).toBe(esperado);
  });

  it("esRojo falla en voz alta ante un color que no sabe leer (no lo deja pasar)", () => {
    expect(() => esRojo("tomato")).toThrow(/no soportado/i);
  });

  it.each([`const c = "#c00";`, `style={{ color: "rgb(200, 0, 0)" }}`, `const c = "hsl(0 90% 40%)";`])(
    "NEGATIVO: auditarRojo atrapa el rojo suelto en %s",
    (codigo) => {
      expect(auditarRojo("X.tsx", codigo, true)).not.toEqual([]);
    },
  );

  it("auditarRojo no da falso positivo con blanco, negro ni anclas de página", () => {
    expect(auditarRojo("X.tsx", `const a = "#fff"; const b = "#000"; <a href="#recorrido" />`, false)).toEqual([]);
  });

  it("ignora el rojo mencionado en comentarios", () => {
    expect(auditarRojo("X.tsx", `// antes usaba bg-red-600 (#b42318)\nconst a = 1;`, false)).toEqual([]);
  });
});

describe("auditarRojo: falla ante lo que no sabe leer y no da falsos positivos", () => {
  it.each([
    ["oklch", `const c = "oklch(0.55 0.22 27)";`],
    ["oklab", `const c = "oklab(0.55 0.2 0.1)";`],
    ["lch", `const c = "lch(45% 80 30)";`],
    ["hwb", `const c = "hwb(0 10% 10%)";`],
    ["color-mix", `const c = "color-mix(in srgb, red 50%, white)";`],
    ["color(display-p3)", `const c = "color(display-p3 1 0 0)";`],
  ])("NEGATIVO: %s no se ignora en silencio (es una violación)", (_n, codigo) => {
    const v = auditarRojo("X.tsx", codigo, true);
    expect(v).not.toEqual([]);
    expect(v.join(" ")).toMatch(/no soportado|no sabe leer/);
  });

  it("NEGATIVO: rgb() con porcentajes se lee y se detecta como rojo", () => {
    expect(auditarRojo("X.tsx", `const c = "rgb(100%, 0%, 0%)";`, true).join(" ")).toMatch(/rojo suelto/);
    expect(auditarRojo("X.tsx", `const c = "rgb(0%, 33%, 39%)";`, true)).toEqual([]);
  });

  it("NEGATIVO: hex con transparencia (#rrggbbaa y #rgba) también se mide", () => {
    expect(auditarRojo("X.tsx", `const c = "#d92d2080";`, true)).not.toEqual([]);
    expect(auditarRojo("X.tsx", `const c = "#f008";`, true)).not.toEqual([]);
    expect(auditarRojo("X.tsx", `const c = "#0b556380";`, true)).toEqual([]);
  });

  it.each([
    `<path fill="red" />`,
    `style={{ color: "crimson" }}`,
    `const s = "border: 1px solid firebrick";`,
    `style={{ backgroundColor: 'tomato' }}`,
  ])("NEGATIVO: rojo por NOMBRE en %s", (codigo) => {
    expect(auditarRojo("X.tsx", codigo, true).join(" ")).toMatch(/por nombre/);
  });

  it("no da falso positivo con nombres que no son rojo ni con la palabra 'red' en otro sitio", () => {
    const codigo = `<path fill="none" stroke="currentColor" /> const reducir = 1; const cred = "red-flag no es un color aquí"; style={{ color: "white" }}`;
    expect(auditarRojo("X.tsx", codigo, false)).toEqual([]);
  });

  it("un literal permitido solo vale con su valor exacto", () => {
    expect(auditarRojo("X.tsx", `const c = "#b42318";`, true, ["#b42318"])).toEqual([]);
    expect(auditarRojo("X.tsx", `const c = "#d92d20";`, true, ["#b42318"])).not.toEqual([]);
  });

  it.each([
    ["#fff5f5", false], // blanco cálido, sin croma
    ["#2b1f1f", false], // casi negro con un matiz imperceptible
    ["#f4e9e4", false], // papel cálido (matiz 18)
    ["#808080", false],
    ["#ff6a00", false], // naranja
    ["#00ffff", false],
    ["#ff4400", false], // matiz 16: justo fuera del rango
    ["#ff3f00", true], // matiz 14.8: justo dentro
    ["#ff0000", true],
    ["#fe0101", true],
    ["#7f1d1d", true], // rojo oscuro: sigue siendo rojo
    ["#f00f", true],
    ["rgb(100%, 0%, 0%)", true],
    ["hsl(0 0% 50%)", false],
  ])("esRojo(%s) = %s (casos de falso positivo y de borde)", (color, esperado) => {
    expect(esRojo(color)).toBe(esperado);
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
