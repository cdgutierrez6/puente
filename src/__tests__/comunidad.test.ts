import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Los archivos de comunidad son requisito de GitHub "Community standards" y de los programas de
// patrocinio (Vercel OSS, GitHub SOSF, Digital Public Goods). Si alguien los borra o los vacía,
// el repo pierde esas señales sin que nada falle: por eso esta prueba rompe el build.
const RAIZ = process.cwd();
const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8");

// Cada archivo exige un contenido mínimo y las frases sin las cuales dejaría de cumplir su función.
const ARCHIVOS_OBLIGATORIOS: ReadonlyArray<{ ruta: string; debeContener: RegExp[] }> = [
  { ruta: "SECURITY.md", debeContener: [/security\/advisories\/new/, /5 días hábiles/, /línea de\s+(>\s*)?emergencias/i] },
  { ruta: "CODE_OF_CONDUCT.md", debeContener: [/Cómo reportar/, /datos personales/i] },
  { ruta: "CONTRIBUTING.md", debeContener: [/npx vitest run/, /good first issue/i, /No hacer daño/i] },
  { ruta: "GOVERNANCE.md", debeContener: [/un solo mantenedor/i, /sucesión/i] },
  { ruta: "CHANGELOG.md", debeContener: [/## \[Sin publicar\]/, /Keep a Changelog/] },
  { ruta: ".github/PULL_REQUEST_TEMPLATE.md", debeContener: [/- \[ \]/, /ayuda en camino/] },
];

// Frases que ninguna superficie del proyecto puede prometer (invariante 3 del plan maestro).
const PROMESAS_PROHIBIDAS = [/rescate garantizado/i, /\b24\/7\b/, /\ba salvo\b/i];

describe("archivos de comunidad y gobernanza", () => {
  it.each(ARCHIVOS_OBLIGATORIOS)("$ruta existe y no está vacío", ({ ruta, debeContener }) => {
    expect(existsSync(join(RAIZ, ruta)), `falta ${ruta}`).toBe(true);
    const texto = leer(ruta);
    expect(texto.trim().length, `${ruta} está casi vacío`).toBeGreaterThan(200);
    for (const patron of debeContener) {
      expect(texto, `${ruta} debe contener ${patron}`).toMatch(patron);
    }
  });

  it.each(ARCHIVOS_OBLIGATORIOS)("$ruta no promete rescate ni disponibilidad", ({ ruta }) => {
    const texto = leer(ruta);
    for (const prohibida of PROMESAS_PROHIBIDAS) {
      expect(texto, `${ruta} contiene ${prohibida}`).not.toMatch(prohibida);
    }
  });

  it("SECURITY.md no inventa un correo de contacto", () => {
    // El canal es el reporte privado de GitHub; un buzón supuesto que nadie lee sería peor que ninguno.
    expect(leer("SECURITY.md")).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  });
});

describe("plantillas de issues", () => {
  const carpeta = join(RAIZ, ".github", "ISSUE_TEMPLATE");
  const formularios = existsSync(carpeta)
    ? readdirSync(carpeta).filter((f) => /\.ya?ml$/.test(f) && f !== "config.yml")
    : [];

  it("hay al menos un formulario de error y uno de propuesta", () => {
    expect(formularios).toEqual(expect.arrayContaining(["bug.yml", "propuesta.yml"]));
  });

  it.each(formularios)("%s declara name, description y body", (archivo) => {
    const texto = leer(join(".github", "ISSUE_TEMPLATE", archivo));
    expect(texto).toMatch(/^name: .+/m);
    expect(texto).toMatch(/^description: .+/m);
    expect(texto).toMatch(/^body:/m);
  });

  it("config.yml desvía las vulnerabilidades al canal privado y desactiva issues en blanco", () => {
    const texto = leer(join(".github", "ISSUE_TEMPLATE", "config.yml"));
    expect(texto).toMatch(/blank_issues_enabled: false/);
    expect(texto).toMatch(/security\/advisories\/new/);
  });

  it("el formulario de error recuerda la emergencia y prohíbe datos personales", () => {
    const texto = leer(join(".github", "ISSUE_TEMPLATE", "bug.yml"));
    expect(texto).toMatch(/número local de emergencias/);
    expect(texto).toMatch(/datos personales reales/);
  });
});
