import { describe, expect, it } from "vitest";
import { evaluarGate, type EntradaGate } from "../gate-calidad";
import { construirMatriz } from "../cobertura";
import type { ArchivoSnapshot } from "../tipos";

const AHORA = new Date("2026-12-15T12:00:00Z");
const ok = <T,>(filas: T[]) => ({ filas, descartadas: 0 });
const archivo = (fuente: "geonames" | "dane-divipola", modificadoEn: string | null, sha = "a".repeat(64)): ArchivoSnapshot => ({
  fuente, archivo: "x", url: "https://x", sha256: sha, bytes: 1, modificadoEn, descargadoEn: AHORA.toISOString(),
});

function entrada(cambios: Partial<EntradaGate> = {}): EntradaGate {
  const paises = ok([{ iso2: "AA", nombre: "Alfa", geonameId: "1" }]);
  const admin1 = ok([{ codigo: "AA.01", nombre: "R", geonameId: "10" }]);
  const admin2 = ok([{ codigo: "AA.01.001", nombre: "M", geonameId: "11" }]);
  return {
    paises, admin1, admin2,
    matriz: construirMatriz({ paises: paises.filas, admin1: admin1.filas, admin2: admin2.filas }),
    snapshot: [archivo("geonames", "2026-12-15T02:00:00Z")],
    licenciasVerificadas: { geonames: true },
    ahora: AHORA,
    ...cambios,
  };
}
const dim = (e: EntradaGate, d: string) => evaluarGate(e).verificaciones.find((v) => v.dimension === d)!;

describe("evaluarGate (7 dimensiones)", () => {
  it("datos sanos: ok, y lo que no se pudo observar queda como no_medido, no como ok", () => {
    const g = evaluarGate(entrada());
    expect(g.verificaciones).toHaveLength(7);
    expect(g.estado).toBe("ok");
    expect(dim(entrada(), "volumen").estado).toBe("no_medido");
    expect(dim(entrada(), "rango").estado).toBe("no_medido");
  });

  it("completitud: archivo vacío falla; líneas descartadas alertan", () => {
    expect(dim(entrada({ admin2: ok([]) }), "completitud").estado).toBe("falla");
    expect(dim(entrada({ admin1: { filas: entrada().admin1.filas, descartadas: 2 } }), "completitud").estado).toBe("alerta");
  });

  it("unicidad: geonameId repetido falla", () => {
    const e = entrada({ admin2: ok([{ codigo: "AA.01.001", nombre: "M", geonameId: "10" }]) });
    expect(dim(e, "unicidad").estado).toBe("falla");
  });

  it("referencial: ADM2 huérfano alerta", () => {
    const paises = ok([{ iso2: "AA", nombre: "Alfa", geonameId: "1" }]);
    const admin2 = ok([{ codigo: "AA.99.001", nombre: "M", geonameId: "11" }]);
    const e = entrada({ admin2, matriz: construirMatriz({ paises: paises.filas, admin1: entrada().admin1.filas, admin2: admin2.filas }) });
    expect(dim(e, "referencial").estado).toBe("alerta");
  });

  it("rango DANE: coordenada imposible falla; fuera de Colombia alerta", () => {
    const m = (lat: number, lng: number) => ({ codDepto: "05", departamento: "A", codMpio: "05001", nombre: "M", lat, lng });
    expect(dim(entrada({ municipiosDane: ok([m(95, -75)]) }), "rango").estado).toBe("falla");
    expect(dim(entrada({ municipiosDane: ok([m(40, -3)]) }), "rango").estado).toBe("alerta");
    expect(dim(entrada({ municipiosDane: ok([m(6, -75)]) }), "rango").estado).toBe("ok");
  });

  it("volumen: cambio mayor a 5 % alerta; igual no", () => {
    const igual = entrada().matriz.map(({ iso2, n1, n2 }) => ({ iso2, n1, n2 }));
    expect(dim(entrada({ matrizPrevia: igual }), "volumen").estado).toBe("ok");
    const distinta = igual.map((f) => ({ ...f, n2: f.n2 + 10 }));
    expect(dim(entrada({ matrizPrevia: distinta }), "volumen").estado).toBe("alerta");
  });

  it("freshness: GeoNames viejo falla, pero un DANE viejo solo se informa", () => {
    expect(dim(entrada({ snapshot: [archivo("geonames", "2026-01-01T00:00:00Z")] }), "freshness").estado).toBe("falla");
    const conDaneViejo = entrada({ snapshot: [archivo("geonames", "2026-12-15T02:00:00Z"), archivo("dane-divipola", "2025-01-25T00:00:00Z")] });
    expect(dim(conDaneViejo, "freshness").estado).toBe("ok");
  });

  it("lineage: SHA inválido o licencia no re-verificada falla", () => {
    expect(dim(entrada({ snapshot: [archivo("geonames", null, "zzz")] }), "lineage").estado).toBe("falla");
    expect(dim(entrada({ licenciasVerificadas: { geonames: false } }), "lineage").estado).toBe("falla");
  });

  it("un solo 'falla' hace fallar el gate completo", () => {
    expect(evaluarGate(entrada({ admin2: ok([]) })).estado).toBe("falla");
  });
});
