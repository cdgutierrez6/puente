/**
 * Pruebas del contenido en BORRADOR de la v1 (T10.14). Protegen lo que no se puede dejar al criterio
 * de quien edite un texto: nada se publica sin firma, las 5 afirmaciones bloqueadas siguen bloqueadas,
 * y cada consejo de VIDA tiene fuente primaria con URL y fecha.
 */
import { describe, expect, it } from "vitest";
import { TIPOS_INCIDENTE } from "@/core/domain/enums";
import { buscarFuente, FUENTES } from "../../fuentes";
import { DATOS_REGISTRADOS, motivoNoRenderizable, resolverConsejos, type DatosGuia } from "../../resolver";
import { CONSEJOS_REGISTRADOS } from "../../resolver";
import { AVISO_PENDIENTE_REVISION, MAX_CONSEJOS_POR_GRUPO, MIN_CONSEJOS_POR_GRUPO } from "../../tipos";
import { validarRegistro } from "../../__tests__/validar-registro";
import {
  CONSEJOS_BORRADOR_ESPERAN_M3A,
  CONSEJOS_BORRADOR_V1,
  FUENTES_GUIAS_V1,
  TODOS_LOS_CONSEJOS_BORRADOR_V1,
} from "../global/registro-borrador";

const HOY = "2026-12-15";
const TODOS = TODOS_LOS_CONSEJOS_BORRADOR_V1;

/**
 * Las amenazas futuras se validan con el mismo validador haciéndolas pasar por `OTRO` solo en esta
 * copia: así su texto, fuentes y fechas se auditan HOY aunque el tipo aún no exista.
 */
const COMO_VALIDABLES = TODOS.map((c) => ({ ...c, amenaza: "OTRO" as const }));
const DATOS_V1: DatosGuia = { consejos: COMO_VALIDABLES, revisiones: [], fuentes: FUENTES_GUIAS_V1 };

describe("guías v1 en borrador: nada se publica", () => {
  it("todo consejo nuevo nace en `borrador`, versión 1 y sin bloqueo resuelto", () => {
    for (const c of TODOS) {
      expect(c.estado, c.id).toBe("borrador");
      expect(c.version, c.id).toBe(1);
    }
  });

  it("ninguno es renderizable, ni siquiera con las fuentes registradas", () => {
    for (const c of COMO_VALIDABLES) expect(motivoNoRenderizable(c, DATOS_V1), c.id).not.toBeNull();
  });

  it("el registro oficial sigue con 0 consejos publicados (esta tarea no lo conecta)", () => {
    expect(CONSEJOS_REGISTRADOS.filter((c) => c.estado === "publicada")).toEqual([]);
    expect(FUENTES).toEqual([]);
  });

  it("con los datos v1 cargados, toda amenaza responde 'Pendiente de revisión por un experto'", () => {
    for (const amenaza of TIPOS_INCIDENTE) {
      const datos: DatosGuia = { consejos: CONSEJOS_BORRADOR_V1, revisiones: [], fuentes: FUENTES_GUIAS_V1 };
      const r = resolverConsejos(amenaza, "durante", { pais: "CO", idioma: "es", hoy: HOY }, datos);
      expect(r).toEqual({ estado: "pendiente", aviso: AVISO_PENDIENTE_REVISION });
    }
  });
});

describe("guías v1: cumplen las invariantes del registro", () => {
  it("el validador oficial no encuentra errores", () => {
    expect(validarRegistro(DATOS_V1, { hoy: HOY, release: true }).errores).toEqual([]);
  });

  it("los ids son únicos y no se pisan con el registro oficial", () => {
    const ids = TODOS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    const oficiales = new Set(DATOS_REGISTRADOS.consejos.map((c) => c.id));
    expect(ids.filter((i) => oficiales.has(i))).toEqual([]);
  });

  it("cada consejo de VIDA tiene al menos una fuente primaria con https, URL y fecha de consulta", () => {
    for (const c of TODOS.filter((x) => x.prioridad === "VIDA")) {
      // `fuentes: []` solo se admite si la certeza ya lo marca como no publicable (D) y dice por qué.
      if (c.fuentes.length === 0) {
        expect(c.certeza, c.id).toBe("D");
        expect(c.notaConflicto, c.id).toBeTruthy();
        continue;
      }
      const fuentes = c.fuentes.map((r) => buscarFuente(r.fuenteId, FUENTES_GUIAS_V1));
      expect(fuentes.every(Boolean), c.id).toBe(true);
      expect(fuentes.some((f) => f!.tipo === "primaria"), c.id).toBe(true);
      for (const f of fuentes) {
        expect(f!.url.startsWith("https://"), f!.id).toBe(true);
        expect(f!.fechaConsulta, f!.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });

  it("toda fuente registrada la usa algún consejo (sin fuentes sueltas)", () => {
    const usadas = new Set(TODOS.flatMap((c) => c.fuentes.map((r) => r.fuenteId)));
    expect(FUENTES_GUIAS_V1.filter((f) => !usadas.has(f.id)).map((f) => f.id)).toEqual([]);
  });

  it("`reemplazaA` apunta a un consejo global de la misma amenaza y fase", () => {
    const porId = new Map(TODOS.map((c) => [c.id, c]));
    for (const c of TODOS.filter((x) => x.reemplazaA)) {
      const g = porId.get(c.reemplazaA!);
      expect(g, `${c.id} reemplaza a ${c.reemplazaA}`).toBeDefined();
      expect(g!.ambito.pais).toBe("global");
      expect(g!.amenaza).toBe(c.amenaza);
      expect(g!.fase).toBe(c.fase);
    }
  });

  it("los consejos globales traen inglés y solo citan a la IFRC", () => {
    for (const c of TODOS.filter((x) => x.ambito.pais === "global")) {
      expect(c.texto.en, c.id).toBeTruthy();
      expect(c.dependePais, c.id).toBe(false);
      expect(c.fuentes.every((r) => r.fuenteId.startsWith("F-IFRC")), c.id).toBe(true);
    }
  });
});

describe("guías v1: cantidad por (amenaza, fase)", () => {
  const porGrupo = new Map<string, number>();
  for (const c of TODOS.filter((x) => x.ambito.pais === "CO")) {
    const k = `${c.amenaza}/${c.fase}`;
    porGrupo.set(k, (porGrupo.get(k) ?? 0) + 1);
  }

  it("la fase `durante` de cada una de las 6 amenazas tiene entre 5 y 8 consejos", () => {
    for (const a of ["SISMO", "INUNDACION", "DESLIZAMIENTO", "INCENDIO", "TSUNAMI", "ERUPCION_VOLCANICA"]) {
      const n = porGrupo.get(`${a}/durante`) ?? 0;
      expect(n, a).toBeGreaterThanOrEqual(MIN_CONSEJOS_POR_GRUPO);
      expect(n, a).toBeLessThanOrEqual(MAX_CONSEJOS_POR_GRUPO);
    }
  });

  it("ninguna fase pasa del máximo", () => {
    for (const [k, n] of porGrupo) expect(n, k).toBeLessThanOrEqual(MAX_CONSEJOS_POR_GRUPO);
  });

  it("documenta los grupos que HOY no llegan al mínimo (hay que completarlos o fusionarlos antes de publicar)", () => {
    // No es un fallo: las fuentes de 10b no dan más. Pero el invariante 4 romperá el build el día que
    // se publique un grupo con menos de cinco; este test hace visible la deuda en vez de esconderla.
    const cortos = [...porGrupo].filter(([, n]) => n < MIN_CONSEJOS_POR_GRUPO).map(([k]) => k).sort();
    expect(cortos).toEqual([
      "DESLIZAMIENTO/antes",
      "DESLIZAMIENTO/despues",
      "ERUPCION_VOLCANICA/antes",
      "ERUPCION_VOLCANICA/despues",
      "INCENDIO/antes",
      "INCENDIO/despues",
      "INUNDACION/despues",
      "SISMO/despues",
      "TSUNAMI/despues",
    ]);
  });
});

describe("guías v1: lo que NO debe publicarse queda bloqueado", () => {
  const porId = (id: string) => TODOS.find((c) => c.id === id)!;

  it("los 5 consejos que 10b marca como no publicables siguen en C/D con su nota de conflicto", () => {
    const ids = [
      "inundacion.durante.vehiculo-en-agua", // X-3
      "inundacion.durante.vehiculo-arrastrado", // X-4: cifra de profundidad
      "tsunami.durante.altura-y-distancia-minimas", // X-5: cifras de tsunami
      "sismo.durante.salir-si-construccion-informal", // X-1: salir o quedarse por construcción
      "volcan.durante.ceniza-en-techos", // cifra de ceniza
    ];
    for (const id of ids) {
      const c = porId(id);
      expect(c, id).toBeDefined();
      expect(["C", "D"], id).toContain(c.certeza);
      expect(c.estado, id).toBe("borrador");
      expect(c.notaConflicto, id).toBeTruthy();
    }
  });

  it("los dos de vehículo llevan bloqueo de experto acuático", () => {
    for (const id of ["inundacion.durante.vehiculo-en-agua", "inundacion.durante.vehiculo-arrastrado"]) {
      expect(porId(id).bloqueos).toContain("EXPERTO_ACUATICO");
    }
  });

  it("ningún texto manda a agacharse bajo una mesa (contradicción con la UNGRD, NO VERIFICADO)", () => {
    for (const c of TODOS) {
      for (const t of [c.texto.es, c.texto.en ?? ""]) expect(t, c.id).not.toMatch(/\bmesa\b|\bdesk\b|\btable\b/i);
    }
  });

  it("ningún texto trae cifras de ceniza, de profundidad de vehículo ni de tsunami", () => {
    const ceniza = porId("volcan.durante.ceniza-en-techos").texto.es;
    expect(ceniza).not.toMatch(/\d|cent[ií]metro|pulgada/i);
    expect(porId("inundacion.durante.vehiculo-arrastrado").texto.es).not.toMatch(/\d|cent[ií]metro|pulgada|metro/i);
    expect(porId("tsunami.durante.altura-y-distancia-minimas").texto.es).not.toMatch(/\d|kil[óo]metro|\bmetros?\b|milla|pies/i);
  });

  it("la única cifra de profundidad es la de PERSONAS (Ready.gov e IFRC coinciden)", () => {
    const conCentimetros = TODOS.filter((c) => /cent[ií]metro|centimeter/i.test(c.texto.es + (c.texto.en ?? "")));
    expect(conCentimetros.map((c) => c.id).sort()).toEqual([
      "global.inundacion.durante.no-caminar-en-agua-en-movimiento",
      "inundacion.durante.no-caminar-en-agua-en-movimiento",
    ]);
  });

  it("el consejo sin fuente abierta (fogatas) no puede publicarse: certeza D", () => {
    const c = porId("incendio.antes.no-hacer-fogatas-ni-quemas");
    expect(c.fuentes).toEqual([]);
    expect(c.certeza).toBe("D");
  });

  it("tsunami solo aplica a regiones del Pacífico, no a todo el país", () => {
    for (const c of TODOS.filter((x) => x.amenaza === "TSUNAMI" && x.ambito.pais === "CO")) {
      expect(c.ambito.regiones?.length, c.id).toBeGreaterThan(0);
    }
  });
});

describe("guías v1: promoción de amenazas futuras (M3a)", () => {
  it("`CONSEJOS_BORRADOR_V1` solo contiene amenazas que existen en TIPOS_INCIDENTE", () => {
    for (const c of CONSEJOS_BORRADOR_V1) expect(TIPOS_INCIDENTE as readonly string[], c.id).toContain(c.amenaza);
  });

  it("lo que espera a M3a es exactamente tsunami y volcán (se promueve solo cuando el tipo exista)", () => {
    const amenazas = new Set(CONSEJOS_BORRADOR_ESPERAN_M3A.map((c) => c.amenaza));
    const esperadas = ["TSUNAMI", "ERUPCION_VOLCANICA"].filter((a) => !(TIPOS_INCIDENTE as readonly string[]).includes(a));
    expect([...amenazas].sort()).toEqual([...esperadas].sort());
  });

  it("no se pierde ningún consejo en la partición", () => {
    expect(CONSEJOS_BORRADOR_V1.length + CONSEJOS_BORRADOR_ESPERAN_M3A.length).toBe(TODOS.length);
  });
});
