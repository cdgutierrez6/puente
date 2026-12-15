import { describe, expect, it } from "vitest";
import { agruparZonas, RADIO_AGRUPACION_PX, resumenGrupo, ZOOM_SIN_AGRUPAR, type Punto } from "../agrupar";
import { DIAMETRO_GRUPO, diametroPorTotal } from "../marcador";
import { conteosZona, contarPorNivel, type ZonaMapa } from "../zonas";

const zona = (codMpio: string, total = 5, criticos = 0, desactualizados = 0): ZonaMapa => ({
  codMpio,
  nombre: `Zona ${codMpio}`,
  lat: 0,
  lng: 0,
  total,
  criticos,
  desactualizados,
});

/** Proyección de prueba: la posición en píxeles sale de un mapa codMpio → punto. */
const proyectarDesde = (puntos: Record<string, Punto>) => (z: ZonaMapa) => puntos[z.codMpio];

describe("agruparZonas", () => {
  it("deja sola a cada zona que está lejos de las demás", () => {
    const zonas = [zona("a"), zona("b"), zona("c")];
    const grupos = agruparZonas(zonas, proyectarDesde({ a: { x: 0, y: 0 }, b: { x: 200, y: 0 }, c: { x: 0, y: 200 } }), { zoom: 8 });
    expect(grupos.map((g) => g.zonas.length)).toEqual([1, 1, 1]);
  });

  it("junta las que se solaparían y nombra al grupo por sus miembros", () => {
    const zonas = [zona("a"), zona("b"), zona("c")];
    const grupos = agruparZonas(zonas, proyectarDesde({ a: { x: 0, y: 0 }, b: { x: 10, y: 5 }, c: { x: 300, y: 0 } }), { zoom: 8 });
    expect(grupos).toHaveLength(2);
    expect(grupos.find((g) => g.zonas.length === 2)?.id).toBe("a+b");
  });

  it("la semilla es la zona más urgente: el grupo hereda su nivel y su posición", () => {
    const tranquila = { ...zona("a", 5), lat: 1, lng: 1 };
    const urgente = { ...zona("b", 5, 2), lat: 2, lng: 2 };
    const [g] = agruparZonas([tranquila, urgente], proyectarDesde({ a: { x: 0, y: 0 }, b: { x: 5, y: 5 } }), { zoom: 8 });
    expect(g.nivel).toBe("critico");
    expect([g.lat, g.lng]).toEqual([2, 2]);
    expect(g.zonas.map((z) => z.codMpio)).toEqual(["b", "a"]);
  });

  it("cada zona queda en exactamente un grupo (nada se pierde ni se duplica)", () => {
    const zonas = Array.from({ length: 12 }, (_, i) => zona(String(i), 5 + i, i % 3));
    const puntos = Object.fromEntries(zonas.map((z, i) => [z.codMpio, { x: (i % 4) * 30, y: Math.floor(i / 4) * 30 }]));
    const grupos = agruparZonas(zonas, proyectarDesde(puntos), { zoom: 8 });
    const codigos = grupos.flatMap((g) => g.zonas.map((z) => z.codMpio)).sort();
    expect(codigos).toEqual(zonas.map((z) => z.codMpio).sort());
  });

  it("garantía de no solapamiento: dos grupos distintos siempre quedan a >= RADIO_AGRUPACION_PX", () => {
    const zonas = Array.from({ length: 30 }, (_, i) => zona(String(i), 5 + (i % 7), i % 4 === 0 ? 1 : 0));
    const puntos = Object.fromEntries(zonas.map((z, i) => [z.codMpio, { x: (i * 37) % 400, y: (i * 53) % 300 }]));
    const grupos = agruparZonas(zonas, proyectarDesde(puntos), { zoom: 8 });
    for (let i = 0; i < grupos.length; i++) {
      for (let j = i + 1; j < grupos.length; j++) {
        const a = puntos[grupos[i].zonas[0].codMpio];
        const b = puntos[grupos[j].zonas[0].codMpio];
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(RADIO_AGRUPACION_PX);
      }
    }
  });

  it("con zoom de detalle no agrupa ni siquiera zonas en el mismo punto", () => {
    const zonas = [zona("a"), zona("b")];
    const grupos = agruparZonas(zonas, proyectarDesde({ a: { x: 0, y: 0 }, b: { x: 0, y: 0 } }), { zoom: ZOOM_SIN_AGRUPAR });
    expect(grupos).toHaveLength(2);
  });

  it("sin zonas no hay grupos", () => {
    expect(agruparZonas([], () => ({ x: 0, y: 0 }), { zoom: 5 })).toEqual([]);
  });

  it("el radio cubre al marcador más grande y al de grupo: sin solapes visuales posibles", () => {
    // Un marcador de zona mide hasta diametroPorTotal(∞) y el de grupo DIAMETRO_GRUPO; el aro de
    // foco suma 6 px por lado. Si alguien agranda un marcador sin subir el radio, esto falla.
    const mayor = Math.max(diametroPorTotal(10_000), DIAMETRO_GRUPO);
    expect(RADIO_AGRUPACION_PX).toBeGreaterThanOrEqual(mayor + 6);
  });
});

describe("resumenGrupo", () => {
  it("nombra a todas las zonas, suma los totales y dice cómo actuar", () => {
    const [g] = agruparZonas([zona("a", 6, 1), zona("b", 5, 2)], proyectarDesde({ a: { x: 0, y: 0 }, b: { x: 1, y: 1 } }), { zoom: 5 });
    const texto = resumenGrupo(g);
    expect(texto).toContain("Grupo de 2 zonas cercanas: Zona b, Zona a");
    expect(texto).toContain("11 solicitudes activas en total");
    expect(texto).toContain("3 críticas");
    expect(texto).toContain("acercar");
  });
});

describe("contarPorNivel / conteosZona", () => {
  it("cuenta cada nivel y siempre devuelve los tres", () => {
    expect(contarPorNivel([])).toEqual({ critico: 0, alta: 0, activa: 0 });
    expect(contarPorNivel([zona("a", 5, 1), zona("b", 9), zona("c", 5), zona("d", 5)])).toEqual({ critico: 1, alta: 1, activa: 2 });
  });

  it("conteosZona usa singular y plural y omite lo que es cero", () => {
    expect(conteosZona(zona("a", 1))).toEqual(["1 solicitud activa"]);
    expect(conteosZona(zona("a", 7, 1, 2))).toEqual(["7 solicitudes activas", "1 crítica", "2 desactualizadas"]);
  });
});
