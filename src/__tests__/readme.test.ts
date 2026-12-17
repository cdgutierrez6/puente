// Invariantes del README: es la primera pantalla que ve un patrocinador o una organización.
// Por qué un test: un enlace roto o una promesa de rescate en el README es una mentira pública
// que nadie nota hasta que alguien la cita. Aquí rompe el build.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { PROMESAS_PROHIBIDAS } from "@/content/glosario";

const RAIZ = resolve(__dirname, "..", "..");
const READMES = [
  { archivo: "README.md", declaracion: "nadie atiende" },
  { archivo: "README.en.md", declaracion: "nobody answers" },
] as const;

/** Enlaces relativos [texto](ruta) sin ancla ni esquema; se ignoran los bloques de código. */
export function enlacesRelativos(markdown: string): string[] {
  const sinCodigo = markdown.replace(/```[\s\S]*?```/g, "");
  const rutas: string[] = [];
  for (const m of sinCodigo.matchAll(/\]\(([^)\s]+)\)/g)) {
    const destino = m[1].split("#")[0];
    if (!destino || /^[a-z][a-z0-9+.-]*:/i.test(destino) || destino.startsWith("//")) continue;
    rutas.push(destino);
  }
  return rutas;
}

describe("enlacesRelativos", () => {
  it("ignora URLs, anclas y código", () => {
    const md = "[a](docs/x.md) [b](https://x.org) [c](#ancla) [d](docs/y.md#sec)\n```\n[e](no/existe.md)\n```";
    expect(enlacesRelativos(md)).toEqual(["docs/x.md", "docs/y.md"]);
  });
});

describe.each(READMES)("$archivo", ({ archivo, declaracion }) => {
  const texto = readFileSync(join(RAIZ, archivo), "utf8");

  it("todos sus enlaces relativos apuntan a algo que existe", () => {
    const rotos = enlacesRelativos(texto).filter((r) => !existsSync(resolve(dirname(join(RAIZ, archivo)), decodeURI(r))));
    expect(rotos).toEqual([]);
  });

  it("dice con claridad que nadie atiende SOS y que el número local de emergencia es el 123", () => {
    const bajo = texto.toLowerCase();
    expect(bajo).toContain(declaracion);
    expect(texto).toContain("123");
  });

  it("no promete rescate, tiempos ni ayuda en camino", () => {
    // Una frase entre comillas se MENCIONA (p. ej. 'no promete "ayuda en camino"'), no se promete.
    const bajo = texto.replace(/["“][^"”\n]*["”]/g, "").toLowerCase();
    expect(PROMESAS_PROHIBIDAS.filter((p) => bajo.includes(p))).toEqual([]);
  });
});
