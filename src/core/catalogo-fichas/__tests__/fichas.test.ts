import { describe, expect, it } from "vitest";
import { CATEGORIAS_NECESIDAD, type CategoriaNecesidad } from "../../domain/enums";
import { motorReglas } from "../../triage/reglas";
import { calcularPrioridad } from "../../triage/prioridad";
import { ATAJOS } from "../../../components/solicitar/constantes";
import { FRASE_POR_CATEGORIA } from "../../../components/solicitar-v2/componerTexto";
import { FICHA_POR_CATEGORIA } from "../../../components/solicitar-v2/respuestas";
import { FICHAS, LISTA_FICHAS, creaCaso } from "../fichas";
import { CODIGOS_FICHA, type CodigoFicha, type FichaConCaso } from "../tipos";
import { aplicarFichasAlTriaje } from "../urgenciaMinima";

/** Las 8 fichas que equivalen 1:1 a una categoría de v1 (12b §5.2, "Compatibilidad"). */
const HEREDADA_DE: ReadonlyArray<readonly [CodigoFicha, CategoriaNecesidad]> = [
  ["ATRAPADO", "RESCATE_BUSQUEDA"],
  ["HERIDOS", "MEDICO"],
  ["AGUA", "AGUA_POTABLE"],
  ["COMIDA", "ALIMENTOS"],
  ["REFUGIO", "REFUGIO"],
  ["HIGIENE", "HIGIENE"],
  ["COMUNICAR", "COMUNICACION"],
  ["OTRA_COSA", "OTROS"],
];

const conCaso = LISTA_FICHAS.filter(creaCaso);
const clasificar = (texto: string) => motorReglas.clasificar({ texto, canal: "WEB" });

describe("catálogo: forma", () => {
  it("tiene las 26 fichas y cada código apunta a su propia entrada", () => {
    expect(CODIGOS_FICHA).toHaveLength(26);
    expect(new Set(CODIGOS_FICHA).size).toBe(26);
    for (const c of CODIGOS_FICHA) expect(FICHAS[c].codigo).toBe(c);
  });

  it("los códigos son ASCII estables (se guardarán como texto)", () => {
    for (const c of CODIGOS_FICHA) expect(c).toMatch(/^[A-Z_]+$/);
  });
});

describe("invariante 1: padre válido o BUSCO_PERSONA", () => {
  it("toda ficha con Caso tiene un padre de CATEGORIAS_NECESIDAD", () => {
    for (const f of conCaso) expect(CATEGORIAS_NECESIDAD).toContain(f.padre);
  });

  it("la única ficha sin Caso es BUSCO_PERSONA y redirige", () => {
    const sinCaso = LISTA_FICHAS.filter((f) => !f.creaCaso);
    expect(sinCaso.map((f) => f.codigo)).toEqual(["BUSCO_PERSONA"]);
    expect(FICHAS.BUSCO_PERSONA).toMatchObject({ creaCaso: false, redirigeA: "BUSCAR_PERSONA" });
  });
});

describe("invariante 2: las 8 heredadas son idénticas a v1", () => {
  it.each(HEREDADA_DE)("%s coincide con la categoría %s de v1 (etiqueta, ícono, frase)", (codigo, categoria) => {
    const ficha = FICHAS[codigo] as FichaConCaso;
    expect(ficha.padre).toBe(categoria);
    expect(ficha.etiqueta).toBe(FICHA_POR_CATEGORIA[categoria].etiqueta);
    expect(ficha.icono).toBe(FICHA_POR_CATEGORIA[categoria].icono);
    expect(ficha.frase).toBe(FRASE_POR_CATEGORIA[categoria]);
  });

  it("las frases de los atajos de v1 (ATAJOS) están en el catálogo sin cambios", () => {
    const frasesDelCatalogo = conCaso.map((f) => f.frase);
    for (const atajo of ATAJOS) expect(frasesDelCatalogo).toContain(atajo.frase);
  });

  it("las 8 categorías de v1 tienen exactamente una ficha heredada", () => {
    expect(HEREDADA_DE.map(([, c]) => c).sort()).toEqual([...CATEGORIAS_NECESIDAD].sort());
  });
});

describe("invariante 3: motorReglas(frase) devuelve el padre; ATRAPADO es CRITICO_VIDA", () => {
  it.each(conCaso.map((f) => [f.codigo, f] as const))("%s se clasifica en su padre", async (_codigo, ficha) => {
    const r = await clasificar(ficha.fraseTriaje);
    expect(r.categoriaPrimaria).toBe(ficha.padre);
  });

  it("ATRAPADO da CRITICO_VIDA", async () => {
    const r = await clasificar((FICHAS.ATRAPADO as FichaConCaso).fraseTriaje);
    expect(r.urgencia).toBe("CRITICO_VIDA");
  });

  it("fraseTriaje solo AÑADE a frase (nunca la reescribe)", () => {
    for (const f of conCaso) expect(f.fraseTriaje.startsWith(f.frase)).toBe(true);
  });

  it("solo HERIDOS necesita reforzar la frase v1 (defecto de léxico documentado)", () => {
    const reforzadas = conCaso.filter((f) => f.fraseTriaje !== f.frase).map((f) => f.codigo);
    expect(reforzadas).toEqual(["HERIDOS"]);
  });
});

describe("invariante 4: con fichas, el score no baja respecto al texto v1", () => {
  it.each(conCaso.map((f) => [f.codigo, f] as const))("%s", async (_codigo, ficha) => {
    // Texto v1 equivalente: la frase v1 de la categoría padre (lo que se habría escrito sin fichas).
    const v1 = calcularPrioridad(await clasificar(FRASE_POR_CATEGORIA[ficha.padre])).score;
    const triaje = aplicarFichasAlTriaje(await clasificar(ficha.fraseTriaje), [ficha.codigo]);
    expect(calcularPrioridad(triaje).score).toBeGreaterThanOrEqual(v1);
  });
});

describe("invariante 11: sin campo libre ni diagnóstico", () => {
  const CAMPOS_PERMITIDOS = new Set([
    "codigo", "etiqueta", "etiquetaClara", "icono", "iconoNuevo", "cluster", "activaBanderas", "subPreguntas",
    "soloFase", "nota", "creaCaso", "padre", "frase", "fraseTriaje", "urgenciaMinima", "redirigeA",
  ]);

  it("ninguna ficha tiene un campo fuera de la lista (nadie añade un texto libre de 'condición médica')", () => {
    for (const f of LISTA_FICHAS) for (const campo of Object.keys(f)) expect(CAMPOS_PERMITIDOS.has(campo)).toBe(true);
  });

  it("toda subpregunta es de respuesta cerrada: ≥2 opciones con id y etiqueta", () => {
    for (const f of LISTA_FICHAS) {
      for (const p of f.subPreguntas ?? []) {
        expect(p.opciones.length).toBeGreaterThanOrEqual(2);
        for (const o of p.opciones) expect(o.id && o.etiqueta).toBeTruthy();
      }
    }
  });

  it("AYUDA_MOVILIDAD pregunta qué necesita, no una condición", () => {
    const textos = FICHAS.AYUDA_MOVILIDAD.subPreguntas!.flatMap((p) => [p.pregunta, ...p.opciones.map((o) => o.etiqueta)]).join(" ").toLowerCase();
    expect(textos).not.toMatch(/diagn|par[aá]lisis|enfermedad|padece/);
  });
});

describe("seguridad: nada promete rescate, tiempos ni lleva teléfono", () => {
  const PROHIBIDAS = [/ayuda en camino/i, /ya vamos/i, /rescate garantizado/i, /en \d+ (min|hora)/i, /recibimos tu aviso/i, /pánico|panico/i];

  it("etiquetas, frases y subpreguntas están limpias", () => {
    for (const f of LISTA_FICHAS) {
      const textos = [f.etiqueta, f.etiquetaClara ?? "", ...(f.creaCaso ? [f.frase, f.fraseTriaje] : []),
        ...(f.subPreguntas ?? []).flatMap((p) => [p.pregunta, ...p.opciones.map((o) => o.etiqueta)])];
      for (const t of textos) for (const re of PROHIBIDAS) expect(t).not.toMatch(re);
    }
  });

  it("ninguna frase contiene 7 o más dígitos seguidos, '#' ni '@' (el servidor la rechazaría como dato personal)", () => {
    for (const f of conCaso) expect(f.fraseTriaje).not.toMatch(/\d{7}|#|@/);
  });

  it("NINO_SOLO no pide ningún dato del niño", () => {
    expect(FICHAS.NINO_SOLO.subPreguntas).toBeUndefined();
  });

  it("LIMPIEZA solo en fase RECUPERACION", () => {
    expect(FICHAS.LIMPIEZA.soloFase).toBe("RECUPERACION");
  });
});
