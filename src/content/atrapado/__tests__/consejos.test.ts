import { describe, expect, it } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { REVISIONES } from "@/content/guias/revisiones";
import { esFuenteUngrd } from "@/content/guias/fuentes";
import { motivoNoRenderizable, resolverConsejos, type ContextoGuia, type DatosGuia } from "@/content/guias/resolver";
import { problemasDeTexto } from "@/content/guias/resolver";
import { validarRegistro } from "@/content/guias/__tests__/validar-registro";
import { AVISO_PENDIENTE_REVISION, FRASES_PROHIBIDAS } from "@/content/guias/tipos";
import {
  CONSEJOS_ATRAPADO,
  FRASES_INMOVILIDAD_PROHIBIDAS,
  FUENTES_ATRAPADO,
  IDS_TARJETA_MINIMA,
} from "@/content/guias/consejos/CO/atrapado";
import { CONSEJOS_AYUDAR_A_ATRAPADO } from "@/content/guias/consejos/CO/ayudar-a-atrapado";
import { CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_PERSONAS, CHIPS_RESPONDE, guiaDeEscenario, OPCIONES_VEHICULO, ESCENARIOS, TODOS_LOS_CHIPS, TEXTO_SOLO_LLAMAR, TEXTO_SIN_GUIA_OFICIAL } from "../chips";
import { ENCABEZADO_TARJETA, PIE_TARJETA, cuentaPalabras, lineasDeTarjeta, MAX_LINEAS_TARJETA, MAX_PALABRAS_POR_LINEA } from "../tarjeta-5-lineas";

const HOY = "2026-12-16";
const TODOS = [...CONSEJOS_ATRAPADO, ...CONSEJOS_AYUDAR_A_ATRAPADO];
const DATOS: DatosGuia = { consejos: TODOS, revisiones: REVISIONES, fuentes: FUENTES_ATRAPADO };
const CTX: ContextoGuia = { pais: "CO", idioma: "es", hoy: HOY };
const textosDe = (c: (typeof TODOS)[number]) => [c.texto.es, c.textoCorto?.es].filter((t): t is string => !!t);

describe("registro de atrapado: cumple las invariantes del modelo (build roja)", () => {
  it("pasa el validador completo, también como release", () => {
    expect(validarRegistro(DATOS, { hoy: HOY, release: true }).errores).toEqual([]);
  });

  it("los ids no se repiten entre atrapado y ayudar-a-atrapado", () => {
    expect(new Set(TODOS.map((c) => c.id)).size).toBe(TODOS.length);
  });
});

describe("0 publicadas; solo la tarjeta mínima es provisional (D-13-3)", () => {
  it("ningún consejo está `publicada`: sin firma no hay publicación", () => {
    expect(TODOS.filter((c) => c.estado === "publicada")).toEqual([]);
  });

  it("los provisionales son exactamente los 5 de la tarjeta, de la fase atrapado y VIDA", () => {
    const prov = TODOS.filter((c) => c.estado === "publicada_provisional");
    expect(prov.map((c) => c.id).sort()).toEqual([...IDS_TARJETA_MINIMA].sort());
    for (const c of prov) {
      expect(c.fase).toBe("atrapado");
      expect(c.prioridad).toBe("VIDA");
      expect(c.bloqueos).toEqual([]);
    }
  });

  it("cada línea provisional cita SOLO a la UNGRD, con url https y fecha de consulta", () => {
    for (const c of TODOS.filter((x) => x.estado === "publicada_provisional")) {
      expect(c.fuentes.length).toBeGreaterThan(0);
      for (const ref of c.fuentes) {
        const f = FUENTES_ATRAPADO.find((x) => x.id === ref.fuenteId)!;
        expect(esFuenteUngrd(f), `${c.id} -> ${f.id}`).toBe(true);
        expect(f.url.startsWith("https://")).toBe(true);
        expect(f.fechaConsulta).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("el modo 'ayudar a atrapado' no tiene NINGÚN consejo visible", () => {
    expect(resolverConsejos("SISMO", "ayudar-a-atrapado", CTX, DATOS)).toEqual({ estado: "pendiente", aviso: AVISO_PENDIENTE_REVISION });
    for (const c of CONSEJOS_AYUDAR_A_ATRAPADO) expect(motivoNoRenderizable(c, DATOS), c.id).not.toBeNull();
  });

  it("resolver (la puerta real) muestra solo la tarjeta, rotulada como provisional", () => {
    const r = resolverConsejos("SISMO", "atrapado", CTX, DATOS);
    expect(r.estado).toBe("publicada");
    if (r.estado !== "publicada") return;
    expect(r.consejos.map((c) => c.id)).toEqual([...IDS_TARJETA_MINIMA]);
    for (const c of r.consejos) {
      expect(c.provisional).toBe(true);
      expect(c.avisos.join(" ")).toContain("sin firma");
    }
  });

  it("cada consejo con fuente tiene url y fecha; sin fuente declara ser PROPUESTA", () => {
    for (const c of TODOS) {
      if (c.fuentes.length === 0) {
        expect(c.notaConflicto ?? "", `${c.id} sin fuente`).toMatch(/^(PROPUESTA|BLOQUEADO|Fuente:)/);
      }
      for (const ref of c.fuentes) {
        const f = FUENTES_ATRAPADO.find((x) => x.id === ref.fuenteId);
        expect(f, `${c.id}: ${ref.fuenteId}`).toBeDefined();
        expect(f!.url).toMatch(/^https:\/\//);
        expect(f!.fechaConsulta).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
});

describe("correcciones obligatorias del juez 14", () => {
  it("(1) ningún consejo dice 'no te muevas' absoluto ni 'moverte puede derrumbar más'", () => {
    for (const c of TODOS) {
      for (const t of textosDe(c)) {
        for (const { patron, razon } of FRASES_INMOVILIDAD_PROHIBIDAS) expect(patron.test(t), `${c.id}: ${razon}`).toBe(false);
      }
    }
  });

  it("(1) la lista negra SÍ detecta las frases (un test que no falla no protege)", () => {
    const malas = ["No te muevas.", "Moverte puede derrumbar más.", "Quédate quieto.", "Permanece inmóvil."];
    for (const m of malas) expect(FRASES_INMOVILIDAD_PROHIBIDAS.some(({ patron }) => patron.test(m)), m).toBe(true);
  });

  it("(1) el movimiento lento queda BLOQUEADO por médico", () => {
    const c = TODOS.find((x) => x.id === "sismo.atrapado.movimiento-lento")!;
    expect(c.bloqueos).toContain("MEDICO");
    expect(motivoNoRenderizable({ ...c, estado: "publicada" }, DATOS)).toMatch(/bloqueado/);
  });

  it("(2) aviso de gas: sin llamas ni interruptores y avisar desde otro lugar seguro; conflicto explícito", () => {
    for (const id of ["sismo.atrapado.aviso-gas", "sismo.ayudar.aviso-gas"]) {
      const c = TODOS.find((x) => x.id === id)!;
      expect(c.texto.es).toMatch(/llamas/);
      expect(c.texto.es).toMatch(/interruptores/);
      expect(c.estado).toBe("borrador");
      expect(c.notaConflicto).toMatch(/CONFLICTO C1/);
    }
    expect(TODOS.find((x) => x.id === "sismo.atrapado.aviso-gas")!.texto.es).toMatch(/otro lugar seguro/);
    expect(TODOS.find((x) => x.id === "sismo.atrapado.mensaje-texto")!.notaConflicto).toMatch(/gas/);
  });

  it("(4) los golpes llevan condición de parada y están marcados PROPUESTA", () => {
    const c = TODOS.find((x) => x.id === "sismo.atrapado.golpes-tres-veces")!;
    expect(c.texto.es).toMatch(/sigue sus indicaciones/);
    expect(c.texto.es).toMatch(/haz silencio cuando te lo pidan/);
    expect(c.notaConflicto).toMatch(/PROPUESTA/);
    expect(c.estado).toBe("borrador");
  });

  it("(3) vehículo en el agua: bloqueado, y la guía de chips solo manda a llamar", () => {
    const c = TODOS.find((x) => x.id === "inundacion.atrapado.vehiculo-agua")!;
    expect(c.bloqueos).toContain("EXPERTO_ACUATICO");
    expect(guiaDeEscenario("vehiculo", "en-el-agua")).toEqual({ tipo: "solo-llamar", texto: TEXTO_SOLO_LLAMAR });
  });
});

describe("lista negra de 09 §8.3 y jerga", () => {
  it("ningún texto del contenido cae en FRASES_PROHIBIDAS ni en la jerga/promesas del glosario", () => {
    const textos = [
      ...TODOS.flatMap(textosDe),
      ENCABEZADO_TARJETA,
      PIE_TARJETA,
      TEXTO_SOLO_LLAMAR,
      TEXTO_SIN_GUIA_OFICIAL,
      ...TODOS_LOS_CHIPS.map((c) => c.etiqueta),
    ];
    for (const t of textos) {
      for (const { patron, razon } of FRASES_PROHIBIDAS) expect(patron.test(t), `"${t}" (${razon})`).toBe(false);
      expect(encontrarJerga(t), t).toEqual([]);
    }
    for (const c of TODOS) expect(problemasDeTexto(c), c.id).toEqual([]);
  });

  it("nada de 'Recibimos tu aviso' ni 'enviado': sin coordinador de turno no se promete atención", () => {
    for (const t of [...TODOS.flatMap(textosDe), PIE_TARJETA, ENCABEZADO_TARJETA]) {
      expect(t).not.toMatch(/recibimos tu aviso|enviado|ya avisamos/i);
    }
  });

  it("modo 'ayudar': sin instrucciones de extracción ni símbolos de los equipos de rescate", () => {
    for (const c of CONSEJOS_AYUDAR_A_ATRAPADO) {
      for (const t of textosDe(c)) {
        expect(t, c.id).not.toMatch(/extra[eé]|remov|levant(a|e)\s+(el|la|los|las)|palanca|desescombr|(?<![\p{L}])(V|L-\d|D-\d)(?![\p{L}])/iu);
      }
    }
  });
});

describe("tarjeta mínima", () => {
  it("tiene 5 líneas y ninguna pasa de 12 palabras", () => {
    const r = resolverConsejos("SISMO", "atrapado", CTX, DATOS);
    if (r.estado !== "publicada") throw new Error("la tarjeta debería resolverse");
    const lineas = lineasDeTarjeta(r.consejos);
    expect(lineas).toHaveLength(MAX_LINEAS_TARJETA);
    for (const l of lineas) expect(cuentaPalabras(l), l).toBeLessThanOrEqual(MAX_PALABRAS_POR_LINEA);
  });

  it("el número local va primero (placeholder del registro, no una cifra escrita aquí)", () => {
    expect(ENCABEZADO_TARJETA).toContain("{NUMERO_EMERGENCIA}");
    expect(ENCABEZADO_TARJETA).not.toMatch(/\d/);
  });

  it("si el resolver deja pasar menos líneas, la tarjeta sale con menos (no inventa)", () => {
    expect(lineasDeTarjeta([])).toEqual([]);
  });
});

describe("chips y escenarios", () => {
  const ids = new Set(TODOS.map((c) => c.id));

  it("todo id que piden los escenarios existe en el registro, con la fase atrapado", () => {
    const escenarios = [
      guiaDeEscenario("escombros"),
      guiaDeEscenario("encerrado"),
      guiaDeEscenario("vehiculo", "bajo-escombros"),
      guiaDeEscenario("agua"),
    ];
    for (const g of escenarios) {
      if (g.tipo !== "consejos") throw new Error("se esperaba consejos");
      for (const id of g.ids) {
        expect(ids.has(id), id).toBe(true);
        expect(TODOS.find((c) => c.id === id)!.fase).toBe("atrapado");
      }
    }
  });

  it("'En un vehículo' hace una segunda pregunta antes de mostrar nada", () => {
    const g = guiaDeEscenario("vehiculo");
    expect(g.tipo).toBe("preguntar");
    expect(OPCIONES_VEHICULO.map((o) => o.id)).toEqual(["bajo-escombros", "en-el-agua"]);
  });

  it("ningún escenario pide consejos bloqueados", () => {
    for (const e of ESCENARIOS) {
      const g = guiaDeEscenario(e.id, e.id === "vehiculo" ? "bajo-escombros" : undefined);
      if (g.tipo !== "consejos") continue;
      for (const id of g.ids) {
        const c = TODOS.find((x) => x.id === id)!;
        expect(c.bloqueos.filter((b) => b === "EXPERTO_ACUATICO"), id).toEqual([]);
      }
    }
  });

  it("lodo o nieve admite que no hay guía oficial y manda a llamar", () => {
    expect(guiaDeEscenario("lodo-nieve")).toEqual({ tipo: "solo-llamar", texto: TEXTO_SIN_GUIA_OFICIAL });
    expect(TEXTO_SIN_GUIA_OFICIAL).toMatch(/no encontramos una guía oficial/);
  });

  it("las etiquetas de cada grupo de chips no se repiten", () => {
    for (const grupo of [ESCENARIOS, OPCIONES_VEHICULO, CHIPS_PERSONAS, CHIPS_HERIDOS, CHIPS_PELIGROS, CHIPS_RESPONDE]) {
      expect(new Set(grupo.map((c) => c.id)).size).toBe(grupo.length);
      expect(new Set(grupo.map((c) => c.etiqueta)).size).toBe(grupo.length);
    }
  });
});
