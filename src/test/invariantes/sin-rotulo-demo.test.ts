// El sitio se presenta como "Proyecto completo, sin datos reales": la palabra "demo"/"demostración" no
// debe volver a lo que lee un visitante. Se leen los literales y el texto JSX con el compilador de
// TypeScript (comentarios e identificadores no cuentan); las rutas, el modo interno PUENTE_MODO=demo y
// los comandos de consola son nombres técnicos y siguen igual.
import { describe, it, expect } from "vitest";
import { join } from "node:path";
import ts from "typescript";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "./repo";

/** Nombres técnicos que contienen "demo" y no son prosa. */
const TECNICOS = [/[\w./()[\]-]*\/demo[\w./-]*/g, /\bdb:(?:seed|reset):demo\b/g, /\bPUENTE_MODO=demo\b/g];

/** Mensajes que solo salen por consola de quien despliega, nunca en una página. */
const SOLO_CONSOLA = ["Seed demo bloqueado: "];

export function rotulaDemo(texto: string): boolean {
  if (SOLO_CONSOLA.includes(texto)) return false;
  const limpio = TECNICOS.reduce((t, patron) => t.replace(patron, ""), texto).trim();
  if (/demostraci/i.test(limpio) || /\bDEMO\b|\bDemo\b/.test(limpio)) return true;
  // "demo" suelto en minúscula es el valor del modo o una clave; dentro de una frase es texto visible.
  return /\bdemo\b/i.test(limpio) && /\s/.test(limpio);
}

export function textosDe(nombre: string, codigo: string): string[] {
  const fuente = ts.createSourceFile(nombre, codigo, ts.ScriptTarget.Latest, true);
  const textos: string[] = [];
  const visitar = (nodo: ts.Node) => {
    if (ts.isImportDeclaration(nodo) || ts.isExportDeclaration(nodo)) return;
    if (ts.isStringLiteralLike(nodo) || ts.isJsxText(nodo) || ts.isTemplateHead(nodo) || ts.isTemplateMiddleOrTemplateTail(nodo)) {
      textos.push(nodo.text);
    }
    ts.forEachChild(nodo, visitar);
  };
  visitar(fuente);
  return textos;
}

describe("ningún texto visible rotula el proyecto como demo", () => {
  it.each(["DEMO", "Demostración", "Probar la demo (60 s)", "Esto es una demostración."])("detecta «%s»", (t) => {
    expect(rotulaDemo(t)).toBe(true);
  });

  it.each(["demo", "/demo/panel", "npm run db:seed:demo", "src/core/demo/datos.ts", "demo:reinicio", "Datos de ejemplo"])(
    "deja pasar el nombre técnico «%s»",
    (t) => expect(rotulaDemo(t)).toBe(false),
  );

  it("lee texto JSX y literales, no comentarios ni imports", () => {
    expect(textosDe("x.tsx", '// demo\nimport x from "../demo";\nconst a = <p>Una demo {"DEMO"}</p>;')).toEqual(["Una demo ", "DEMO"]);
  });

  it("el código que se publica no tiene ninguno", () => {
    const archivos = listarArchivos(join(RAIZ, "src"), (r) => /\.(ts|tsx|js)$/.test(r) && !/__tests__|\.test\.|[\\/]test[\\/]/.test(r));
    expect(archivos.length).toBeGreaterThan(100);
    const hallazgos = archivos.flatMap((ruta) =>
      textosDe(ruta, leer(ruta))
        .filter(rotulaDemo)
        .map((t) => `${aRutaRelativa(ruta)}: ${t.trim().slice(0, 90)}`),
    );
    expect(hallazgos).toEqual([]);
  });

  it("los guiones de video (narración, rótulos y avisos) tampoco", () => {
    const video = join(RAIZ, "scripts", "demo-video");
    const archivos = [...listarArchivos(join(video, "capitulos"), (r) => r.endsWith(".mjs")), join(video, "lib", "config.mjs")];
    expect(archivos.length).toBeGreaterThan(8);
    const hallazgos = archivos.flatMap((ruta) =>
      textosDe(ruta, leer(ruta))
        .filter(rotulaDemo)
        .map((t) => `${aRutaRelativa(ruta)}: ${t.trim().slice(0, 90)}`),
    );
    expect(hallazgos).toEqual([]);
  });
});
