import { describe, it, expect } from "vitest";
import { NIVELES_PRIORIDAD } from "@/core/domain/enums";
import { FAQ } from "../informacion";
import {
  COMO_FUNCIONA,
  FAQ_INICIO,
  HECHOS_CONFIANZA,
  RESPUESTA_DIRECTA,
  TARJETAS_ROL,
  faqDeInicio,
} from "../inicio";
import { ETIQUETA_ESTADO, PUNTOS_PILOTO } from "../estado-piloto";
import {
  ETIQUETA_PRIORIDAD,
  ORDEN_PRIORIDAD,
  PRIORIDAD_HUMANA,
  descripcionPrioridad,
  etiquetaPrioridad,
} from "../glosario";

const palabras = (s: string) => s.trim().split(/\s+/).length;

describe("respuesta directa de la home (AEO)", () => {
  it("tiene entre 40 y 80 palabras", () => {
    const n = palabras(RESPUESTA_DIRECTA);
    expect(n).toBeGreaterThanOrEqual(40);
    expect(n).toBeLessThanOrEqual(80);
  });

  it("dice qué NO es (no reemplaza al 123) y qué datos guarda", () => {
    expect(RESPUESTA_DIRECTA).toMatch(/no reemplaza al 123/i);
    expect(RESPUESTA_DIRECTA).toMatch(/tel[eé]fono/i);
    expect(RESPUESTA_DIRECTA).toMatch(/direcci[oó]n/i);
  });
});

describe("secciones de la home", () => {
  it("son 3 pasos, 3 hechos de confianza y 3 tarjetas por rol", () => {
    expect(COMO_FUNCIONA).toHaveLength(3);
    expect(HECHOS_CONFIANZA).toHaveLength(3);
    expect(TARJETAS_ROL.map((t) => t.clave)).toEqual(["afectado", "voluntario", "coordinador"]);
  });

  it("cada tarjeta de rol lleva a una ruta interna distinta", () => {
    const hrefs = TARJETAS_ROL.map((t) => t.href);
    expect(new Set(hrefs).size).toBe(3);
    for (const h of hrefs) expect(h).toMatch(/^\//);
  });

  it("la FAQ de la home son 4-5 preguntas tomadas de la FAQ general (sin duplicar texto)", () => {
    expect(FAQ_INICIO.length).toBeGreaterThanOrEqual(4);
    expect(FAQ_INICIO.length).toBeLessThanOrEqual(5);
    for (const f of FAQ_INICIO) expect(FAQ).toContain(f);
  });

  it("faqDeInicio falla ruidosamente si una pregunta deja de existir", () => {
    expect(() => faqDeInicio(["pregunta que no existe"])).toThrow(/no encuentra la pregunta/);
  });

  it("los hechos de confianza no inventan métricas ni testimonios", () => {
    const texto = HECHOS_CONFIANZA.map((h) => `${h.titulo} ${h.descripcion}`).join(" ");
    expect(texto).not.toMatch(/testimonio|\d+\s?%|miles de|\d{2,}\s+(casos|personas|familias)/i);
  });
});

describe("estado del piloto", () => {
  it("cada punto tiene id único, estado válido y detalle", () => {
    const ids = PUNTOS_PILOTO.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PUNTOS_PILOTO) {
      expect(Object.keys(ETIQUETA_ESTADO)).toContain(p.estado);
      expect(p.detalle.length).toBeGreaterThan(30);
    }
  });

  it("es honesto: hay puntos pendientes y ninguno promete cifras", () => {
    expect(PUNTOS_PILOTO.some((p) => p.estado === "pendiente")).toBe(true);
    expect(PUNTOS_PILOTO.map((p) => p.detalle).join(" ")).not.toMatch(/testimonio|\d+\s?%/i);
  });
});

describe("glosario único", () => {
  it("toda prioridad del dominio tiene etiqueta y frase (añadir un nivel sin texto rompe aquí)", () => {
    for (const n of NIVELES_PRIORIDAD) {
      expect(ETIQUETA_PRIORIDAD[n]).toBeTruthy();
      expect(PRIORIDAD_HUMANA[n]).toBeTruthy();
    }
    expect([...ORDEN_PRIORIDAD].sort()).toEqual([...NIVELES_PRIORIDAD].sort());
  });

  it("las etiquetas son Crítico/Alto/Medio/Informativo, con tilde", () => {
    expect(NIVELES_PRIORIDAD.map((n) => ETIQUETA_PRIORIDAD[n])).toEqual(["Crítico", "Alto", "Medio", "Informativo"]);
  });

  it("un valor desconocido no rompe la UI: se devuelve tal cual", () => {
    expect(etiquetaPrioridad("CRITICO")).toBe("Crítico");
    expect(etiquetaPrioridad("RARO")).toBe("RARO");
    expect(descripcionPrioridad("RARO")).toBe("RARO");
    expect(descripcionPrioridad("ALTO")).toMatch(/^Alta/);
  });

  it("el contenido no usa 'reclamar' para el concepto que el glosario llama 'Tomar caso'", () => {
    const textos = [RESPUESTA_DIRECTA, ...FAQ.map((f) => f.a), ...COMO_FUNCIONA.map((p) => p.descripcion)];
    for (const t of textos) expect(t).not.toMatch(/reclam/i);
  });
});

import {
  GLOSARIO_TECNICO,
  JERGA_PROHIBIDA,
  encontrarJerga,
  frasesLargas,
  textoParaAudiencia,
  type AudienciaGlosario,
  type ClaveGlosario,
} from "../glosario";

describe("glosario técnico (T1.5)", () => {
  const entradas = Object.entries(GLOSARIO_TECNICO) as [ClaveGlosario, (typeof GLOSARIO_TECNICO)[ClaveGlosario]][];

  it("todo término marcado tiene nombre interno y definición", () => {
    expect(entradas.length).toBeGreaterThanOrEqual(7);
    for (const [clave, e] of entradas) {
      expect(e.interno.length, clave).toBeGreaterThan(2);
      expect(e.definicion.length, clave).toBeGreaterThan(30);
    }
  });

  it("todo término de la lista negra aparece como 'interno' de alguna entrada o está justificado", () => {
    // Los términos sin entrada propia son jerga genérica (api, cookie…): solo se prohíben.
    const internos = entradas.map(([, e]) => quitarTildesTest(e.interno));
    const cubiertos = JERGA_PROHIBIDA.filter((t) => internos.some((i) => i.includes(quitarTildesTest(t))));
    expect(cubiertos).toEqual(expect.arrayContaining(["k-anonimato", "pii", "triage", "token", "reclamo"]));
  });

  it("la persona afectada nunca ve jerga ni promesas, ni en pantalla ni en la definición", () => {
    for (const [clave, e] of entradas) {
      const texto = textoParaAudiencia(clave, "personaAfectada");
      if (texto) expect(encontrarJerga(texto), `${clave} pantalla`).toEqual([]);
      expect(encontrarJerga(e.definicion), `${clave} definición`).toEqual([]);
    }
  });

  it("voluntarios tampoco ven siglas técnicas; el coordinador sí puede ver su término de trabajo", () => {
    for (const [clave] of entradas) {
      const t = textoParaAudiencia(clave, "voluntario");
      if (t) expect(encontrarJerga(t), clave).toEqual([]);
    }
    expect(textoParaAudiencia("hiloMediado", "coordinador")).toBe("Hilo mediado");
    expect(textoParaAudiencia("reclamo", "coordinador")).toBe("Tomar caso");
  });

  it("cada audiencia declarada es una de las tres válidas", () => {
    const validas: AudienciaGlosario[] = ["personaAfectada", "voluntario", "coordinador"];
    for (const [, e] of entradas) expect(Object.keys(e.pantalla).sort()).toEqual([...validas].sort());
  });

  it("lectura fácil: ninguna frase de pantalla o definición pasa de 18 palabras", () => {
    for (const [clave, e] of entradas) {
      const textos = [e.definicion, ...(Object.values(e.pantalla) as (string | null)[]).filter((x): x is string => !!x)];
      for (const t of textos) expect(frasesLargas(t), clave).toEqual([]);
    }
  });
});

describe("lista negra de jerga (T1.5)", () => {
  it("detecta cada palabra prohibida (caso negativo: el detector sí falla)", () => {
    for (const p of ["k-anonimato", "PII", "Triage", "token", "reclamo", "payload", "idempotente", "endpoint"]) {
      expect(encontrarJerga(`Esto usa ${p} en pantalla.`), p).toContain(p.toLowerCase());
    }
    expect(encontrarJerga("Tu ayuda está en camino")).toContain("en camino");
    expect(encontrarJerga("Estarás A SALVO")).toContain("a salvo");
    expect(encontrarJerga("Te garantizamos ayuda")).toContain("garantizamos");
  });

  it("no da falsos positivos dentro de otras palabras", () => {
    expect(encontrarJerga("La capital tiene una tokenización")).toEqual([]);
    expect(encontrarJerga("Cuéntanos qué necesitas. Una persona lo revisa.")).toEqual([]);
  });

  it("los textos públicos ya escritos de la home no tienen jerga ni promesas", () => {
    const textos = [RESPUESTA_DIRECTA, ...COMO_FUNCIONA.map((p) => p.descripcion)];
    for (const t of textos) expect(encontrarJerga(t)).toEqual([]);
  });
});

function quitarTildesTest(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}
