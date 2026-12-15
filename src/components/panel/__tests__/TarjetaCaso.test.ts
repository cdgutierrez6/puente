import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, it, expect, vi } from "vitest";
import type { NivelPrioridad } from "@prisma/client";

vi.mock("@/app/panel/RevelarContacto", () => ({
  RevelarContacto: () => createElement("button", null, "Ver contacto"),
}));

import { TarjetaCaso, type AccionesPanel, type CasoTarjeta, type PermisosTarjeta } from "../TarjetaCaso";

const ok = async () => ({ ok: true as const });
const acciones: AccionesPanel = { verificar: ok, reclamar: ok, enProgreso: ok, completar: ok, liberar: ok, descartar: ok };
const permisos: PermisosTarjeta = { usuarioId: "yo", puedeVerificar: true, puedeOperar: true };

function caso(parcial: Partial<CasoTarjeta> = {}): CasoTarjeta {
  return {
    id: "c1",
    prioridadNivel: "CRITICO",
    municipio: { nombre: "Municipio de Ejemplo" },
    viaIntake: "AUTO_REPORTE",
    estadoVerificacion: "NO_VERIFICADO",
    caducaEn: null,
    resumenPublico: "[Ejemplo] Familia sin agua potable",
    items: [{ id: "i1", categoria: "AGUA_POTABLE", estado: "NUEVO", reclamos: [] }],
    ...parcial,
  };
}

const html = (c: CasoTarjeta, p: PermisosTarjeta = permisos) =>
  renderToStaticMarkup(createElement("ul", null, createElement(TarjetaCaso, { caso: c, permisos: p, acciones })));

describe("TarjetaCaso", () => {
  it("la prioridad se dice con TEXTO y una FORMA, no solo con color", () => {
    const formas = new Set<string>();
    for (const [nivel, texto] of [["CRITICO", "Crítico"], ["ALTO", "Alto"], ["MEDIO", "Medio"], ["INFORMATIVO", "Informativo"]] as [NivelPrioridad, string][]) {
      const out = html(caso({ prioridadNivel: nivel }));
      expect(out).toContain(texto);
      formas.add(out.match(/<svg[^>]*>(.*?)<\/svg>/)![1].replace(/\s+/g, " "));
    }
    expect(formas.size).toBe(4); // cuatro formas distintas
  });

  it("necesidad nueva: 'Tomar caso' visible y 'Ya no necesario' dentro del menú", () => {
    const out = html(caso());
    expect(out).toContain("Tomar caso");
    const menu = out.slice(out.indexOf("<details"));
    expect(menu).toContain("Ya no necesario");
    expect(out.slice(0, out.indexOf("<details"))).not.toContain("Ya no necesario");
  });

  it("descartar y liberar piden confirmación con un <dialog> nativo", () => {
    const nuevo = html(caso());
    expect(nuevo).toContain("<dialog");
    expect(nuevo).toContain("¿Descartar esta necesidad?");

    const reclamado = html(
      caso({ items: [{ id: "i1", categoria: "AGUA", estado: "ASIGNADO", reclamos: [{ id: "r1", usuarioId: "yo" }] }] }),
    );
    expect(reclamado).toContain("¿Liberar esta necesidad?");
  });

  it("completar, en progreso y reclamar NO piden confirmación (avanzan el flujo)", () => {
    const out = html(
      caso({ items: [{ id: "i1", categoria: "AGUA", estado: "EN_PROGRESO", reclamos: [{ id: "r1", usuarioId: "yo" }] }] }),
    );
    expect(out).not.toContain("¿Completar");
    expect(out.match(/<dialog/g)).toHaveLength(1); // solo el de liberar
  });

  it("ítem asignado: principal 'Marcar en progreso'; contacto, completar y liberar en el menú", () => {
    const out = html(
      caso({ items: [{ id: "i1", categoria: "AGUA", estado: "ASIGNADO", reclamos: [{ id: "r1", usuarioId: "otro" }] }] }),
    );
    const antes = out.slice(0, out.indexOf("<details"));
    const menu = out.slice(out.indexOf("<details"));
    expect(antes).toContain("Marcar en progreso");
    for (const t of ["Ver contacto", "Completar", "Liberar"]) expect(menu).toContain(t);
  });

  it("marca como 'Tuyo' solo el reclamo propio", () => {
    const item = (usuarioId: string) => ({ id: "i1", categoria: "AGUA", estado: "ASIGNADO" as const, reclamos: [{ id: "r", usuarioId }] });
    expect(html(caso({ items: [item("yo")] }))).toContain("Tuyo");
    expect(html(caso({ items: [item("otro")] }))).not.toContain("Tuyo");
  });

  it("sin permiso de operar no hay botones de acción sobre los ítems", () => {
    const out = html(caso(), { ...permisos, puedeOperar: false });
    expect(out).not.toContain("Tomar caso");
    expect(out).not.toContain("<details");
  });

  it("'Verificar caso' solo para quien puede verificar", () => {
    expect(html(caso())).toContain("Verificar caso");
    const sin = html(caso(), { ...permisos, puedeVerificar: false });
    expect(sin).not.toContain("Verificar caso");
    expect(sin).toContain("Sin verificar");
  });

  it("un caso en disputa NO se muestra como verificado", () => {
    const out = html(caso({ estadoVerificacion: "DISPUTADO" }));
    expect(out).toContain("En disputa");
    expect(out).not.toContain("✓ Verificado");
  });

  it("todo botón de acción mide al menos 44 px (min-h-11)", () => {
    const out = html(caso());
    const botones = out.match(/<button[^>]*>/g) ?? [];
    expect(botones.length).toBeGreaterThan(0);
    // El botón de menú vive en <summary>, no es <button>; comprobamos ambos tipos de control.
    for (const b of botones) expect(b).toContain("min-h-11");
    expect(out.match(/<summary[^>]*>/)![0]).toContain("min-h-11");
  });
});
