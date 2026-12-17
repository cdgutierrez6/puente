import { describe, expect, it } from "vitest";
import { TIPOS_INCIDENTE } from "../../domain/enums";
import { CODIGOS_FICHA, AMENAZAS_PROPUESTAS, PERFILES_TEMPORALES, type AmenazaId } from "../tipos";
import {
  MATRIZ_POR_AMENAZA,
  MAX_FICHAS_VISIBLES,
  PERFIL_TEMPORAL,
  fichasParaAmenaza,
  perfilTemporal,
  visibilidadEnMatriz,
} from "../matriz";

/** Todo lo que el catálogo debe cubrir: el enum de hoy + los 10 tipos que añade M3a. */
const TODAS: readonly AmenazaId[] = [...new Set<AmenazaId>([...TIPOS_INCIDENTE, ...AMENAZAS_PROPUESTAS])];
const codigos = (fs: readonly { codigo: string }[]) => fs.map((f) => f.codigo);

describe("invariante 10: cada tipo tiene perfil temporal y ≥1 ficha primaria", () => {
  it.each(TODAS)("%s", (amenaza) => {
    expect(PERFILES_TEMPORALES).toContain(perfilTemporal(amenaza));
    expect(fichasParaAmenaza(amenaza).visibles.length).toBeGreaterThanOrEqual(1);
  });

  it("todo TipoIncidente del enum tiene entrada en el perfil y en la matriz (un tipo nuevo sin entrada rompe aquí)", () => {
    for (const tipo of TIPOS_INCIDENTE) {
      expect(PERFIL_TEMPORAL[tipo]).toBeDefined();
      expect(MATRIZ_POR_AMENAZA[tipo]).toBeDefined();
    }
  });

  it("no sobran entradas: perfil y matriz cubren exactamente las mismas amenazas", () => {
    expect(Object.keys(PERFIL_TEMPORAL).sort()).toEqual([...TODAS].sort());
    expect(Object.keys(MATRIZ_POR_AMENAZA).sort()).toEqual([...TODAS].sort());
  });

  it("OTRO se trata como SUBITO por seguridad", () => {
    expect(perfilTemporal("OTRO")).toBe("SUBITO");
  });

  it("sequía, calor y frío son LENTO", () => {
    for (const a of ["SEQUIA", "OLA_DE_CALOR", "OLA_DE_FRIO"] as const) expect(perfilTemporal(a)).toBe("LENTO");
  });
});

describe("reglas de la matriz (12b §5.1 y §5.3)", () => {
  it.each(TODAS)("%s: máx. 8 visibles, sin repetidas y todos los códigos son del catálogo", (amenaza) => {
    const { visibles, verMas } = fichasParaAmenaza(amenaza);
    expect(visibles.length).toBeLessThanOrEqual(MAX_FICHAS_VISIBLES);
    const todas = codigos([...visibles, ...verMas]);
    expect(new Set(todas).size).toBe(todas.length);
    for (const c of todas) expect(CODIGOS_FICHA).toContain(c);
  });

  it.each(TODAS)("%s: OTRA_COSA siempre visible y última", (amenaza) => {
    const { visibles } = fichasParaAmenaza(amenaza);
    expect(visibles.at(-1)?.codigo).toBe("OTRA_COSA");
  });

  it("ATRAPADO, HERIDOS y OTRA_COSA nunca se degradan cuando la matriz los marca visibles", () => {
    for (const amenaza of TODAS) {
      const cruda = MATRIZ_POR_AMENAZA[amenaza].visibles;
      const { visibles } = fichasParaAmenaza(amenaza);
      for (const c of ["ATRAPADO", "HERIDOS", "OTRA_COSA"] as const) {
        if (cruda.includes(c)) expect(codigos(visibles)).toContain(c);
      }
    }
  });

  it("ATRAPADO va primera cuando es visible", () => {
    expect(fichasParaAmenaza("SISMO").visibles[0].codigo).toBe("ATRAPADO");
    expect(fichasParaAmenaza("AVENIDA_TORRENCIAL").visibles[0].codigo).toBe("ATRAPADO");
  });

  it("sequía no ofrece ATRAPADO ni HERIDOS (no hay SOS de rescate)", () => {
    const { visibles, verMas } = fichasParaAmenaza("SEQUIA");
    expect(codigos([...visibles, ...verMas])).not.toContain("ATRAPADO");
    expect(codigos([...visibles, ...verMas])).not.toContain("HERIDOS");
    expect(visibilidadEnMatriz("SEQUIA", "ATRAPADO")).toBeNull();
  });

  it("en erupción ATRAPADO está en 'Ver más', no visible (es lo que dice la matriz)", () => {
    expect(visibilidadEnMatriz("ERUPCION_VOLCANICA", "ATRAPADO")).toBe("ver_mas");
    expect(codigos(fichasParaAmenaza("ERUPCION_VOLCANICA").verMas)).toContain("ATRAPADO");
  });

  it("sismo marca 10 y solo 8 se ven: los de menor urgencia bajan a 'Ver más'", () => {
    expect(MATRIZ_POR_AMENAZA.SISMO.visibles).toHaveLength(10);
    const { visibles, verMas } = fichasParaAmenaza("SISMO");
    expect(visibles).toHaveLength(8);
    expect(codigos(visibles)).toEqual(expect.arrayContaining(["ATRAPADO", "HERIDOS", "OTRA_COSA", "AGUA", "REFUGIO"]));
    expect(codigos(verMas)).toContain("COMUNICAR");
  });

  it("lo que sobra de las visibles aparece en 'Ver más' (nada se pierde)", () => {
    const { visibles, verMas } = fichasParaAmenaza("INCENDIO_FORESTAL");
    const todas = new Set(codigos([...visibles, ...verMas]));
    for (const c of MATRIZ_POR_AMENAZA.INCENDIO_FORESTAL.visibles) expect(todas.has(c)).toBe(true);
  });

  it("'Ver más' no repite OTRA_COSA", () => {
    for (const a of TODAS) expect(codigos(fichasParaAmenaza(a).verMas)).not.toContain("OTRA_COSA");
  });

  it("LIMPIEZA solo aparece en fase RECUPERACION", () => {
    const enAguda = fichasParaAmenaza("INUNDACION", "AGUDA");
    const enRecuperacion = fichasParaAmenaza("INUNDACION", "RECUPERACION");
    expect(codigos([...enAguda.visibles, ...enAguda.verMas])).not.toContain("LIMPIEZA");
    expect(codigos([...enRecuperacion.visibles, ...enRecuperacion.verMas])).toContain("LIMPIEZA");
  });

  it("OTRO y AVALANCHA_NIEVE ofrecen lo mismo que sismo (RFC 13 §1.5)", () => {
    expect(codigos(fichasParaAmenaza("OTRO").visibles)).toEqual(codigos(fichasParaAmenaza("SISMO").visibles));
    expect(codigos(fichasParaAmenaza("AVALANCHA_NIEVE").visibles)).toEqual(codigos(fichasParaAmenaza("SISMO").visibles));
  });

  it("las visibles de cada amenaza del RFC 13 §1.5 coinciden (muestra: ola de calor y de frío)", () => {
    expect(codigos(fichasParaAmenaza("OLA_DE_CALOR").visibles).sort()).toEqual(["AGUA", "ENFERMO_GRAVE", "MEDICINAS", "OTRA_COSA"]);
    expect(codigos(fichasParaAmenaza("OLA_DE_FRIO").visibles).sort()).toEqual(
      ["ANIMALES", "COBIJAS_ABRIGO", "ENFERMO_GRAVE", "MEDICINAS", "OTRA_COSA", "REFUGIO", "SUSTENTO"],
    );
  });

  it("cada columna es consistente: una ficha no está a la vez en visibles y en ver_mas", () => {
    for (const a of TODAS) {
      const { visibles, verMas } = MATRIZ_POR_AMENAZA[a];
      for (const c of visibles) expect(verMas).not.toContain(c);
    }
  });
});
