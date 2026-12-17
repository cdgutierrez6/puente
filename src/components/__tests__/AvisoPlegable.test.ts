import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ANCHO_MAXIMO_CELULAR_PX, AvisoPlegable } from "@/components/AvisoPlegable";

const html = () =>
  renderToStaticMarkup(
    // `children` por props: createElement tipa `children` como obligatorio en este componente y el .ts no admite JSX.
    // eslint-disable-next-line react/no-children-prop
    createElement(AvisoPlegable, { resumen: "Resumen corto", children: createElement("p", null, "Texto completo del aviso") }),
  );

describe("AvisoPlegable", () => {
  it("arranca plegado: botón con aria-expanded=false que apunta al panel, y el texto sigue en el documento", () => {
    const out = html();
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain("Resumen corto");
    expect(out).toContain("Texto completo del aviso");
    const controla = out.match(/aria-controls="([^"]+)"/)?.[1];
    expect(controla).toBeTruthy();
    expect(out).toContain(`id="${controla}"`);
  });

  it("el botón mide 44 px de alto como mínimo, se ve solo en celular y su etiqueta visible va en el nombre accesible", () => {
    const out = html();
    expect(out).toMatch(/<button[^>]*class="[^"]*\bmin-h-11\b[^"]*\bnot-max-\[480px\]:hidden\b/);
    // "Ver detalles" NO está en aria-hidden: WCAG 2.5.3 (la etiqueta visible forma parte del nombre).
    expect(out).toMatch(/<span class="[^"]*">Ver detalles<\/span>/);
  });

  it("solo en celular se esconde el panel plegado: en pantallas más anchas el aviso se ve entero", () => {
    expect(html()).toMatch(/<div id="[^"]+" class="max-\[480px\]:hidden">/);
  });

  // Los cortes viven como literales de Tailwind (que solo lee texto): este test los ata a la constante.
  it("los literales de Tailwind coinciden con ANCHO_MAXIMO_CELULAR_PX", () => {
    const fuente = readFileSync(join(process.cwd(), "src/components/AvisoPlegable.tsx"), "utf8");
    expect(fuente).toContain(`max-[${ANCHO_MAXIMO_CELULAR_PX}px]:hidden`);
    expect(fuente).toContain(`not-max-[${ANCHO_MAXIMO_CELULAR_PX}px]:hidden`);
  });
});
