import { describe, it, expect } from "vitest";
import {
  construirWhere,
  hayFiltros,
  hrefCasos,
  leerFiltros,
  ORDEN_CASOS,
  paginasTotales,
  TAMANO_PAGINA,
} from "../filtros";

describe("leerFiltros", () => {
  it("sin parámetros: nada filtrado y página 1", () => {
    expect(leerFiltros({})).toEqual({ prioridad: undefined, estado: undefined, municipio: undefined, mios: false, pagina: 1 });
  });

  it("acepta valores válidos", () => {
    const f = leerFiltros({ prioridad: "CRITICO", estado: "EN_PROGRESO", municipio: "05001", mios: "1", pagina: "3" });
    expect(f).toEqual({ prioridad: "CRITICO", estado: "EN_PROGRESO", municipio: "05001", mios: true, pagina: 3 });
  });

  it("ignora valores desconocidos en vez de fallar", () => {
    const f = leerFiltros({ prioridad: "URGENTISIMO", estado: "DUPLICADO", municipio: "5001; DROP", mios: "si" });
    expect(f).toMatchObject({ prioridad: undefined, estado: undefined, municipio: undefined, mios: false });
  });

  it.each([["0"], ["-4"], ["abc"], ["1.5x"], [""]])("página inválida %j cae a 1", (pagina) => {
    expect(leerFiltros({ pagina }).pagina).toBe(1);
  });

  it("acota una página absurda", () => {
    expect(leerFiltros({ pagina: "99999999999" }).pagina).toBe(10_000);
  });

  it("si un parámetro llega repetido (array) usa el primero", () => {
    expect(leerFiltros({ prioridad: ["ALTO", "CRITICO"] }).prioridad).toBe("ALTO");
  });
});

describe("construirWhere", () => {
  const base = { mios: false, pagina: 1 } as const;

  it("siempre excluye incidentes cerrados", () => {
    expect(construirWhere({ ...base }, "u1")).toEqual({ incidente: { fase: { not: "CERRADO" } } });
  });

  it("filtra por prioridad y municipio en el caso", () => {
    const w = construirWhere({ ...base, prioridad: "ALTO", municipio: "05001" }, "u1");
    expect(w).toMatchObject({ prioridadNivel: "ALTO", codMpio: "05001" });
    expect(w).not.toHaveProperty("items");
  });

  it("estado y 'mis reclamos' se evalúan sobre el MISMO ítem", () => {
    const w = construirWhere({ ...base, estado: "ASIGNADO", mios: true }, "u1");
    expect(w.items).toEqual({
      some: { estado: "ASIGNADO", reclamos: { some: { estado: "ACTIVO", usuarioId: "u1" } } },
    });
  });

  it("'mis reclamos' usa el usuario recibido, no uno fijo", () => {
    const w = construirWhere({ ...base, mios: true }, "otro");
    expect(JSON.stringify(w)).toContain('"usuarioId":"otro"');
  });
});

describe("paginación", () => {
  it("el tamaño de página conserva el tope de 100 que ya tenía el panel", () => {
    expect(TAMANO_PAGINA).toBe(100);
  });

  it.each([
    [0, 1],
    [1, 1],
    [100, 1],
    [101, 2],
    [250, 3],
  ])("%i casos -> %i páginas", (total, paginas) => {
    expect(paginasTotales(total)).toBe(paginas);
  });

  it("el orden termina en un desempate por id (paginación estable)", () => {
    expect(ORDEN_CASOS.at(-1)).toEqual({ id: "asc" });
  });
});

describe("hrefCasos / hayFiltros", () => {
  it("sin filtros es la ruta base limpia", () => {
    expect(hrefCasos({ mios: false, pagina: 1 })).toBe("/panel");
  });

  it("serializa solo lo activo y es reversible con leerFiltros", () => {
    const f = { prioridad: "MEDIO", municipio: "05001", estado: "NUEVO", mios: true, pagina: 2 } as const;
    const href = hrefCasos(f);
    const params = Object.fromEntries(new URL(href, "http://x").searchParams);
    expect(leerFiltros(params)).toEqual(f);
  });

  it("la página por sí sola no cuenta como filtro", () => {
    expect(hayFiltros({ mios: false, pagina: 4 })).toBe(false);
    expect(hayFiltros({ mios: true, pagina: 1 })).toBe(true);
  });
});
