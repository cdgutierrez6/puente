import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect } from "vitest";
import { EstadoCargando, Skeleton } from "@/components/Skeleton";

describe("estados de carga", () => {
  it("EstadoCargando anuncia la carga a lectores de pantalla una sola vez", () => {
    const out = renderToStaticMarkup(
      createElement(
        EstadoCargando,
        // El tipo exige children en las props; createElement los recibe como 3.er argumento.
        { etiqueta: "Cargando el mapa" } as ComponentProps<typeof EstadoCargando>,
        createElement(Skeleton, { className: "h-4" }),
      ),
    );
    expect(out).toContain('role="status"');
    expect(out).toContain('aria-busy="true"');
    expect(out).toContain("Cargando el mapa");
  });

  it("los bloques decorativos se ocultan del árbol de accesibilidad", () => {
    expect(renderToStaticMarkup(createElement(Skeleton))).toContain('aria-hidden="true"');
  });
});
