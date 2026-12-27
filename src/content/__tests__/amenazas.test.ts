import { describe, it, expect } from "vitest";
import { autoridadDeAmenaza } from "@/components/guias/armar-guia";
import { TIPOS_INCIDENTE } from "@/core/domain/enums";
import { encontrarJerga } from "../glosario";
import { FRASES_PROHIBIDAS } from "../guias/tipos";
import {
  CATALOGO_AMENAZAS,
  IDS_AMENAZA,
  PLAZO_REVERIFICACION_DIAS,
  TIPOS_AMENAZA_PROPUESTOS,
  estadoEnModelo,
  fichaDeAmenaza,
  fuentesVencidas,
  type FichaAmenaza,
} from "../amenazas";

const FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const fichas = Object.entries(CATALOGO_AMENAZAS) as Array<[string, FichaAmenaza]>;

describe("exhaustividad contra TIPOS_INCIDENTE", () => {
  it("toda entrada vigente de TIPOS_INCIDENTE tiene ficha", () => {
    for (const tipo of TIPOS_INCIDENTE) {
      expect(CATALOGO_AMENAZAS[tipo], `falta la ficha de ${tipo}`).toBeDefined();
      expect(estadoEnModelo(tipo)).toBe("vigente");
    }
  });

  it("las 10 amenazas nuevas están presentes como propuestas", () => {
    expect(TIPOS_AMENAZA_PROPUESTOS).toHaveLength(10);
    for (const id of TIPOS_AMENAZA_PROPUESTOS) {
      expect(CATALOGO_AMENAZAS[id], `falta la ficha de ${id}`).toBeDefined();
      expect(estadoEnModelo(id)).toBe("propuesto");
    }
  });

  it("no hay fichas de más: el catálogo es vigentes + propuestas, sin otros ids", () => {
    expect([...IDS_AMENAZA].sort()).toEqual([...TIPOS_INCIDENTE, ...TIPOS_AMENAZA_PROPUESTOS].sort());
  });

  /**
   * ALARMA A PROPÓSITO. Cuando la migración M3a (T10.7) añada estos valores a `TIPOS_INCIDENTE`,
   * este test se pone rojo. No es un fallo: es el aviso de que hay que vaciar TIPOS_AMENAZA_PROPUESTOS
   * en `amenazas.ts` y pasar la exhaustividad a igualdad exacta (RFC 13, T10.3 criterio 1).
   */
  it("ninguna propuesta existe ya en TIPOS_INCIDENTE (si falla: M3a se aplicó, ver comentario)", () => {
    const yaVigentes = TIPOS_AMENAZA_PROPUESTOS.filter((id) => (TIPOS_INCIDENTE as readonly string[]).includes(id));
    expect(yaVigentes).toEqual([]);
  });

  it("fichaDeAmenaza devuelve la misma ficha del registro", () => {
    expect(fichaDeAmenaza("SISMO")).toBe(CATALOGO_AMENAZAS.SISMO);
  });
});

describe("mensajes de autoridad", () => {
  const mensajes = fichas.flatMap(([id, f]) => f.mensajes.map((m) => ({ id, ...m })));

  it("hay mensajes que revisar (el test no es vacuo)", () => {
    expect(mensajes.length).toBeGreaterThan(10);
  });

  it("todo mensaje tiene fuenteUrl https y fechaConsulta ISO", () => {
    for (const m of mensajes) {
      expect(m.fuenteUrl, `${m.id}: ${m.texto}`).toMatch(/^https:\/\//);
      expect(m.fechaConsulta, `${m.id}: ${m.texto}`).toMatch(FECHA_ISO);
    }
  });

  it("la fuenteUrl de cada mensaje está registrada en las fuentes de SU ficha", () => {
    for (const [id, f] of fichas) {
      const urls = f.fuentesOficiales.map((x) => x.url);
      for (const m of f.mensajes) {
        expect(urls, `${id} cita una fuente que no registra: ${m.fuenteUrl}`).toContain(m.fuenteUrl);
      }
    }
  });

  it("ningún mensaje contiene promesas, jerga ni frases de la lista negra", () => {
    for (const m of mensajes) {
      expect(encontrarJerga(m.texto), `${m.id}: ${m.texto}`).toEqual([]);
      for (const { patron, razon } of FRASES_PROHIBIDAS) {
        expect(patron.test(m.texto), `${m.id} (${razon}): ${m.texto}`).toBe(false);
      }
    }
  });

  it("todos son borrador: este catálogo no publica consejos sin firma de experto", () => {
    for (const m of mensajes) expect(m.estado).toBe("borrador");
  });

  it("el origen CO solo se declara si la fuente es colombiana", () => {
    for (const [id, f] of fichas) {
      for (const m of f.mensajes.filter((x) => x.origen === "CO")) {
        const fuente = f.fuentesOficiales.find((x) => x.url === m.fuenteUrl);
        expect(fuente?.pais, `${id}: ${m.texto}`).toBe("CO");
      }
    }
  });
});

describe("fuentes oficiales", () => {
  it("toda amenaza con aplicabilidad en Colombia distinta de no_verificado tiene al menos una fuente colombiana", () => {
    for (const [id, f] of fichas) {
      if (f.aplicaA.CO === "no_verificado") continue;
      expect(
        f.fuentesOficiales.some((x) => x.pais === "CO"),
        `${id} aplica en CO (${f.aplicaA.CO}) pero no registra fuente colombiana`,
      ).toBe(true);
    }
  });

  it("todas las URL son https", () => {
    for (const [id, f] of fichas) {
      for (const x of f.fuentesOficiales) expect(x.url, id).toMatch(/^https:\/\//);
    }
  });

  it("no se finge verificación: solo las páginas abiertas llevan fecha, y la fecha es válida", () => {
    for (const [id, f] of fichas) {
      for (const x of f.fuentesOficiales) {
        if (x.tipoAcceso === "pagina_abierta") {
          expect(x.verificadoEn, `${id}: ${x.url}`).toMatch(FECHA_ISO);
        } else {
          expect(x.verificadoEn, `${id}: ${x.url} no se abrió, no puede tener fecha`).toBeNull();
        }
      }
    }
  });

  it("ninguna fecha está en el futuro", () => {
    const hoy = new Date();
    for (const [id, f] of fichas) {
      for (const x of f.fuentesOficiales) {
        if (x.verificadoEn) expect(new Date(x.verificadoEn).getTime(), `${id}: ${x.url}`).toBeLessThanOrEqual(hoy.getTime());
      }
    }
  });

  it("una misma URL no se repite dentro de una ficha", () => {
    for (const [id, f] of fichas) {
      const urls = f.fuentesOficiales.map((x) => x.url);
      expect(new Set(urls).size, id).toBe(urls.length);
    }
  });
});

describe("sismo y tsunami", () => {
  it("no comparten ninguna fuente: cada guía manda a una página de su propia amenaza", () => {
    const tsunami = new Set(CATALOGO_AMENAZAS.TSUNAMI.fuentesOficiales.map((f) => f.url));
    expect(CATALOGO_AMENAZAS.SISMO.fuentesOficiales.map((f) => f.url).filter((u) => tsunami.has(u))).toEqual([]);
  });

  it("la autoridad que se muestra en /recursos/sismo es una página abierta del SGC sobre sismos", () => {
    const fuente = autoridadDeAmenaza("SISMO");
    expect(fuente?.url).toContain("sgc.gov.co");
    expect(fuente?.url).toMatch(/sismo/i);
    expect(fuente?.tipoAcceso).toBe("pagina_abierta");
  });
});

describe("caducidad de fuentes (D-A6)", () => {
  const fichaDePrueba = (verificadoEn: string | null): Record<string, FichaAmenaza> => ({
    SISMO: {
      ...CATALOGO_AMENAZAS.SISMO,
      fuentesOficiales: [
        { nombre: "x", url: "https://x.gov.co/", pais: "CO", tipoAcceso: verificadoEn ? "pagina_abierta" : "no_verificada", verificadoEn },
      ],
    },
  });

  it("con reloj simulado, marca como vencida la fuente más vieja que el plazo", () => {
    const ahora = new Date("2027-03-01T00:00:00Z");
    expect(fuentesVencidas(ahora, 30, fichaDePrueba("2026-12-15"))).toHaveLength(1);
    expect(fuentesVencidas(ahora, 365, fichaDePrueba("2026-12-15"))).toHaveLength(0);
  });

  it("una fuente nunca abierta no caduca: ya consta como no verificada", () => {
    expect(fuentesVencidas(new Date("2030-01-01T00:00:00Z"), 1, fichaDePrueba(null))).toEqual([]);
  });

  it("el día exacto del plazo todavía no cuenta como vencido", () => {
    expect(fuentesVencidas(new Date("2027-01-14T00:00:00Z"), 30, fichaDePrueba("2026-12-15"))).toEqual([]);
  });

  // Se activa sola cuando Cristian fije el plazo (D-A6): hoy es null y el informe no propone cifra.
  it.runIf(PLAZO_REVERIFICACION_DIAS !== null)("ninguna fuente del catálogo real está vencida", () => {
    expect(fuentesVencidas(new Date(), PLAZO_REVERIFICACION_DIAS as number)).toEqual([]);
  });
});

describe("coherencia de las fichas", () => {
  it("categoriasTipicas solo usa categorías que existen hoy", async () => {
    const { CATEGORIAS_NECESIDAD } = await import("@/core/domain/enums");
    for (const [id, f] of fichas) {
      for (const c of f.categoriasTipicas) expect(CATEGORIAS_NECESIDAD, id).toContain(c);
    }
  });

  it("toda amenaza con patrón tiene perfil temporal, y al revés", () => {
    for (const [id, f] of fichas) {
      expect(f.patrones.length > 0, id).toBe(f.perfilesTemporales.length > 0);
    }
  });

  it("las amenazas lentas (P3) no declaran modalidades de rescate estructural ni de lodo", () => {
    for (const [id, f] of fichas) {
      if (!f.patrones.includes("P3")) continue;
      expect(f.modalidadesAtrapamiento, id).not.toContain("ESCOMBROS_ESTRUCTURA");
      expect(f.modalidadesAtrapamiento, id).not.toContain("MOVIMIENTO_MASA_LODO");
    }
  });

  it("la nieve solo es modalidad de la avalancha de nieve (en Colombia 'avalancha' es el flujo de lodo)", () => {
    for (const [id, f] of fichas) {
      if (id === "AVALANCHA_NIEVE") continue;
      expect(f.modalidadesAtrapamiento, id).not.toContain("NIEVE");
    }
  });
});
