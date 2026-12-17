// Test de ARQUITECTURA (ADR-0008): `core/` es la capa de reglas de negocio y no conoce las
// pantallas. `components/` depende de `core/`, nunca al revés; lo que ambas necesitan (textos
// fijos, datos) vive en `content/`. A diferencia de core → lib (deuda congelada en
// arquitectura.test.ts), aquí la deuda es CERO: no hay allowlist y no se debe crear una.
import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { especificadoresDeImport } from "../../test/invariantes/imports";
import { RAIZ, aRutaRelativa, leer, listarArchivos } from "../../test/invariantes/repo";

const RAIZ_CORE = join(RAIZ, "src", "core");

/** Alias `@/components…` o cualquier ruta relativa que pase por un directorio `components`. */
const esImportDeComponents = (especificador: string): boolean =>
  /^@\/components(\/|$)/.test(especificador) || /^\.{1,2}\/(?:.*\/)?components(\/|$)/.test(especificador);

const importsDeComponents = (fuente: string): string[] => especificadoresDeImport(fuente).filter(esImportDeComponents);

/** Producción de core/: los tests de core/ sí pueden importar pantallas para compararse con ellas. */
const archivosDeCore = () =>
  listarArchivos(RAIZ_CORE, (r) => /\.tsx?$/.test(r) && !/(^|[\\/])__tests__[\\/]/.test(r) && !/\.test\.tsx?$/.test(r));

describe("detector de imports core → components (el detector mismo)", () => {
  it("detecta alias, relativos, multilínea y dinámicos", () => {
    const fuente = `
      import { a } from "@/components/sos/textos";
      import b from "../../components/ui";
      import {
        c,
      } from "../components/x";
      const d = await import("../../../components/y");
      export { e } from "@/components";
    `;
    expect(importsDeComponents(fuente)).toHaveLength(5);
  });

  it("ignora core, content, lib, paquetes y falsos amigos ('subcomponents', 'mi-components')", () => {
    const fuente = `
      import { x } from "../domain/tipos";
      import { y } from "@/content/solicitud-no-registrada";
      import { z } from "@/lib/db";
      import r from "react";
      import s from "./subcomponents/a";
      import t from "../mi-components/b";
    `;
    expect(importsDeComponents(fuente)).toEqual([]);
  });

  it("no cuenta imports que solo aparecen en comentarios", () => {
    expect(importsDeComponents(`// import x from "@/components/a"\n/* import y from "../components/b" */`)).toEqual([]);
  });
});

describe("core/ no depende de components/ (sin deuda)", () => {
  it("el escaneo ve código de core/ (el test no es vacuo)", () => {
    expect(archivosDeCore().length).toBeGreaterThan(20);
  });

  it("ningún archivo de producción de core/ importa de components/", () => {
    const violaciones = archivosDeCore().flatMap((archivo) =>
      importsDeComponents(leer(archivo)).map((imp) => `${aRutaRelativa(archivo)} → ${imp}`),
    );
    // Si falla: lo compartido va a `src/content/` (texto o dato puro) o a `core/` (regla), y la
    // pantalla lo importa de allí. Ver docs/adr/0008-core-no-importa-de-components.md.
    expect(violaciones).toEqual([]);
  });
});
