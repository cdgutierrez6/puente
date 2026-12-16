import { describe, expect, it } from "vitest";
import { motivoNoRenderizable, rellenarPlaceholders, resolverConsejos, type ContextoGuia, type DatosGuia } from "../resolver";
import {
  AVISO_IDIOMA_SIN_FIRMA,
  AVISO_NO_OFICIAL_DEL_PAIS,
  AVISO_PENDIENTE_REVISION,
  AVISO_PROVISIONAL_SIN_FIRMA,
  type Consejo,
} from "../tipos";
import { aConsejo, aFuente, datosValidos, firmar, HOY, ROLES_BASE } from "./fixtures";

const ctx = (over: Partial<ContextoGuia> = {}): ContextoGuia => ({ pais: "CO", idioma: "es", hoy: HOY, ...over });
const datos = (consejos: Consejo[], roles = ROLES_BASE, fuentes = [aFuente()]): DatosGuia => ({
  consejos,
  revisiones: consejos.flatMap((c) => firmar(c, roles)),
  fuentes,
});
const ids = (r: ReturnType<typeof resolverConsejos>) => (r.estado === "publicada" ? r.consejos.map((c) => c.id) : []);

describe("puerta de renderizado: motivoNoRenderizable", () => {
  it("deja pasar un consejo firmado, con fuente primaria de lista blanca", () => {
    const d = datosValidos();
    expect(motivoNoRenderizable(d.consejo, d)).toBeNull();
  });

  it("(a) con `bloqueos` NO se muestra, aunque diga publicada y esté firmado", () => {
    const c = aConsejo({ bloqueos: ["MEDICO"] });
    expect(motivoNoRenderizable(c, datos([c]))).toMatch(/bloqueado/);
    expect(resolverConsejos(c.amenaza, c.fase, ctx(), datos([c])).estado).toBe("pendiente");
  });

  it.each(["borrador", "en_revision", "retirada"] as const)("(a) estado %s NO se muestra", (estado) => {
    const c = aConsejo({ estado });
    expect(resolverConsejos(c.amenaza, c.fase, ctx(), datos([c])).estado).toBe("pendiente");
  });

  it("certeza C o D no se muestra nunca", () => {
    for (const certeza of ["C", "D"] as const) {
      const c = aConsejo({ certeza });
      expect(motivoNoRenderizable(c, datos([c]))).toMatch(/certeza/);
    }
  });

  it("publicada sin firmas, o con firmas de otra versión, no se muestra", () => {
    const c = aConsejo();
    expect(motivoNoRenderizable(c, { ...datos([c]), revisiones: [] })).toMatch(/faltan firmas/);
    const d = datos([c]);
    expect(motivoNoRenderizable({ ...c, version: 2 }, { ...d, consejos: [{ ...c, version: 2 }] })).toMatch(/faltan firmas/);
  });

  it("cambiar UN carácter del texto invalida las firmas", () => {
    const c = aConsejo();
    const d = datos([c]);
    const editado = { ...c, texto: { es: c.texto.es + "." } };
    expect(motivoNoRenderizable(editado, d)).toMatch(/faltan firmas/);
    const editadoCorto = { ...c, textoCorto: { es: "Algo nuevo" } };
    expect(motivoNoRenderizable(editadoCorto, d)).toMatch(/faltan firmas/);
  });

  it("una firma posterior de 'rechazado' anula la aprobación previa del mismo rol", () => {
    const c = aConsejo();
    const d = datos([c]);
    const rechazo = firmar(c, ["contenido"], { resultado: "rechazado", fecha: "2026-12-10" });
    expect(motivoNoRenderizable(c, { ...d, revisiones: [...d.revisiones, ...rechazo] })).toMatch(/contenido/);
  });

  it("dos firmas de la MISMA persona no valen como dos miradas", () => {
    const c = aConsejo();
    const revisiones = firmar(c, ROLES_BASE, { revisor: "Ana Pérez" });
    expect(motivoNoRenderizable(c, { ...datos([c]), revisiones })).toMatch(/misma persona/);
  });

  it("la fase de atrapamiento exige además la firma legal", () => {
    const c = aConsejo({ fase: "atrapado", id: "sismo.atrapado.prueba" });
    expect(motivoNoRenderizable(c, datos([c], ROLES_BASE))).toMatch(/legal/);
    expect(motivoNoRenderizable(c, datos([c], [...ROLES_BASE, "legal"]))).toBeNull();
  });

  it("(e) fuente fuera de la lista blanca o sin registrar no se muestra", () => {
    const c = aConsejo();
    expect(motivoNoRenderizable(c, datos([c], ROLES_BASE, [aFuente({ url: "https://ejemplo.com/x" })]))).toMatch(/lista blanca/);
    expect(motivoNoRenderizable(c, datos([c], ROLES_BASE, []))).toMatch(/no registrada/);
    expect(motivoNoRenderizable({ ...c, fuentes: [] }, datos([c]))).toMatch(/sin fuente/);
  });

  it("(b)(c)(d) un texto con frase prohibida o número literal no se muestra aunque esté firmado", () => {
    for (const es of ["Pronto habrá ayuda en camino.", "Llama al 123.", "Tienes 72 horas."]) {
      const c = aConsejo({ texto: { es } });
      expect(motivoNoRenderizable(c, datos([c])), es).toMatch(/texto/);
    }
  });

  it("VIDA exige fuente primaria; SEGURIDAD acepta secundaria", () => {
    const sec = [aFuente({ tipo: "secundaria" })];
    const vida = aConsejo();
    expect(motivoNoRenderizable(vida, datos([vida], ROLES_BASE, sec))).toMatch(/primaria/);
    const seg = aConsejo({ prioridad: "SEGURIDAD" });
    expect(motivoNoRenderizable(seg, datos([seg], ROLES_BASE, sec))).toBeNull();
  });
});

describe("excepción provisional (D-13-3): tan estrecha como se aprobó", () => {
  const provisional = (over: Partial<Consejo> = {}) =>
    aConsejo({ id: "sismo.atrapado.tarjeta-1", fase: "atrapado", estado: "publicada_provisional", ...over });
  const sinFirmas = (c: Consejo, fuentes = [aFuente()]): DatosGuia => ({ consejos: [c], revisiones: [], fuentes });

  it("se muestra SIN firmas si es atrapado + VIDA + fuente primaria UNGRD, y va rotulada", () => {
    const c = provisional();
    expect(motivoNoRenderizable(c, sinFirmas(c))).toBeNull();
    const r = resolverConsejos(c.amenaza, "atrapado", ctx(), sinFirmas(c));
    expect(r.estado).toBe("publicada");
    if (r.estado === "publicada") {
      expect(r.consejos[0].provisional).toBe(true);
      expect(r.consejos[0].avisos).toContain(AVISO_PROVISIONAL_SIN_FIRMA);
      expect(r.consejos[0].etiquetaRevision).toBe(AVISO_PROVISIONAL_SIN_FIRMA);
    }
  });

  it.each([
    ["otra fase", { fase: "durante" as const }],
    ["otra prioridad", { prioridad: "SEGURIDAD" as const }],
    ["certeza C", { certeza: "C" as const }],
    ["con bloqueo", { bloqueos: ["JURIDICO" as const] }],
  ])("NO se muestra con %s", (_n, over) => {
    const c = provisional(over);
    expect(motivoNoRenderizable(c, sinFirmas(c))).not.toBeNull();
  });

  it("NO se muestra si la fuente primaria no es de la UNGRD", () => {
    const c = provisional();
    expect(motivoNoRenderizable(c, sinFirmas(c, [aFuente({ url: "https://www.ready.gov/x" })]))).toMatch(/UNGRD/);
  });

  it("nunca sirve inglés: el inglés no tiene firma", () => {
    const c = provisional({ texto: { es: "Cúbrete la boca.", en: "Cover your mouth." } });
    const r = resolverConsejos(c.amenaza, "atrapado", ctx({ idioma: "en" }), sinFirmas(c));
    if (r.estado === "publicada") {
      expect(r.consejos[0].idiomaServido).toBe("es");
      expect(r.consejos[0].avisos).toContain(AVISO_IDIOMA_SIN_FIRMA);
    } else throw new Error("debía publicarse");
  });
});

describe("resolverConsejos", () => {
  it("sin nada publicable devuelve 'Pendiente de revisión por un experto'", () => {
    expect(resolverConsejos("SISMO", "durante", ctx(), { consejos: [], revisiones: [], fuentes: [] })).toEqual({
      estado: "pendiente",
      aviso: AVISO_PENDIENTE_REVISION,
    });
  });

  it("ordena VIDA antes que SEGURIDAD y COMODIDAD, sin importar `orden`", () => {
    const cs = [
      aConsejo({ id: "sismo.durante.a", prioridad: "COMODIDAD", orden: 1 }),
      aConsejo({ id: "sismo.durante.b", prioridad: "VIDA", orden: 9 }),
      aConsejo({ id: "sismo.durante.c", prioridad: "SEGURIDAD", orden: 2 }),
    ];
    expect(ids(resolverConsejos("SISMO", "durante", ctx(), datos(cs)))).toEqual([
      "sismo.durante.b",
      "sismo.durante.c",
      "sismo.durante.a",
    ]);
  });

  it("filtra por amenaza, fase y país: un consejo de otro país no se mezcla", () => {
    const cs = [aConsejo({ id: "sismo.durante.co" }), aConsejo({ id: "sismo.durante.mx", ambito: { pais: "MX" } })];
    expect(ids(resolverConsejos("SISMO", "durante", ctx(), datos(cs)))).toEqual(["sismo.durante.co"]);
    expect(ids(resolverConsejos("SISMO", "antes", ctx(), datos(cs)))).toEqual([]);
    expect(ids(resolverConsejos("INUNDACION", "durante", ctx(), datos(cs)))).toEqual([]);
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ pais: null }), datos(cs)))).toEqual([]);
  });

  it("el consejo global siempre lleva el aviso 'no es oficial de tu país'", () => {
    const c = aConsejo({ id: "sismo.durante.g", ambito: { pais: "global" }, dependePais: true });
    const r = resolverConsejos("SISMO", "durante", ctx({ pais: "PE" }), datos([c]));
    expect(r.estado === "publicada" && r.consejos[0].avisos).toContain(AVISO_NO_OFICIAL_DEL_PAIS);
  });

  it("el consejo local reemplaza al global indicado en `reemplazaA`", () => {
    const g = aConsejo({ id: "sismo.durante.g", ambito: { pais: "global" } });
    const l = aConsejo({ id: "sismo.durante.l", reemplazaA: "sismo.durante.g" });
    expect(ids(resolverConsejos("SISMO", "durante", ctx(), datos([g, l])))).toEqual(["sismo.durante.l"]);
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ pais: "PE" }), datos([g, l])))).toEqual(["sismo.durante.g"]);
  });

  it("regiones: un consejo de zona costera no sale sin región o en otra región", () => {
    const c = aConsejo({ ambito: { pais: "CO", regiones: ["52", "76"] } });
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ region: "52001" }), datos([c])))).toHaveLength(1);
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ region: "11001" }), datos([c])))).toHaveLength(0);
    expect(ids(resolverConsejos("SISMO", "durante", ctx(), datos([c])))).toHaveLength(0);
  });

  it("condiciones no confirmadas dejan el consejo fuera (no se asume)", () => {
    const c = aConsejo({ condiciones: { vehiculo: true } });
    expect(ids(resolverConsejos("SISMO", "durante", ctx(), datos([c])))).toHaveLength(0);
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ condiciones: { vehiculo: false } }), datos([c])))).toHaveLength(0);
    expect(ids(resolverConsejos("SISMO", "durante", ctx({ condiciones: { vehiculo: true } }), datos([c])))).toHaveLength(1);
  });

  it("inglés: sin firma idioma-en cae a español con aviso; con firma se sirve en inglés", () => {
    const c = aConsejo({ texto: { es: "Cúbrete la cabeza.", en: "Cover your head." } });
    const sin = resolverConsejos("SISMO", "durante", ctx({ idioma: "en" }), datos([c]));
    expect(sin.estado === "publicada" && sin.consejos[0].idiomaServido).toBe("es");
    expect(sin.estado === "publicada" && sin.consejos[0].avisos).toContain(AVISO_IDIOMA_SIN_FIRMA);
    const con = resolverConsejos("SISMO", "durante", ctx({ idioma: "en" }), datos([c], [...ROLES_BASE, "idioma-en"]));
    expect(con.estado === "publicada" && con.consejos[0].texto).toBe("Cover your head.");
  });

  it("marca la revisión vencida pero sigue mostrando el consejo", () => {
    const c = aConsejo({ proximaRevision: "2026-12-10" });
    const r = resolverConsejos("SISMO", "durante", ctx(), datos([c]));
    expect(r.estado === "publicada" && r.consejos[0].revisionVencida).toBe(true);
  });

  it("incluye la fuente con URL y fecha de consulta, y 'Revisada por ... el ...'", () => {
    const c = aConsejo();
    const r = resolverConsejos("SISMO", "durante", ctx(), datos([c]));
    if (r.estado !== "publicada") throw new Error("debía publicarse");
    expect(r.consejos[0].fuentes[0]).toMatchObject({ url: aFuente().url, fechaConsulta: "2026-12-01" });
    expect(r.consejos[0].etiquetaRevision).toBe("Revisada por Organización de prueba el 2026-12-05");
  });
});

describe("placeholders", () => {
  it("el número sale del registro de emergencia del país del EVENTO, no del idioma", () => {
    const c = aConsejo({ texto: { es: "Llama al {NUMERO_EMERGENCIA} y sigue sus indicaciones." } });
    const co = resolverConsejos("SISMO", "durante", ctx({ pais: "CO" }), { ...datos([c]), consejos: [{ ...c, ambito: { pais: "global" } }] });
    expect(co.estado === "publicada" && co.consejos[0].texto).toBe("Llama al 123 y sigue sus indicaciones.");
  });

  it("país sin dato fiable: ofrece el respaldo 112 o 911, nunca un número inventado", () => {
    const c = aConsejo({ ambito: { pais: "global" }, texto: { es: "Llama al {NUMERO_EMERGENCIA}." } });
    const r = resolverConsejos("SISMO", "durante", ctx({ pais: null }), datos([c]));
    expect(r.estado === "publicada" && r.consejos[0].texto).toBe("Llama al 112 o 911.");
  });

  it("un placeholder sin valor (entidad sismológica de un país sin registro) oculta el consejo", () => {
    const c = aConsejo({ ambito: { pais: "global" }, texto: { es: "Informa {ENTIDAD_SISMOLOGICA}." } });
    expect(resolverConsejos("SISMO", "durante", ctx({ pais: "PE" }), datos([c])).estado).toBe("pendiente");
    const ok = resolverConsejos("SISMO", "durante", ctx({ pais: "CO" }), datos([c]));
    expect(ok.estado === "publicada" && ok.consejos[0].texto).toBe("Informa Servicio Geológico Colombiano.");
  });

  it("rellenarPlaceholders no deja llaves sueltas", () => {
    expect(rellenarPlaceholders("a {NUMERO_EMERGENCIA}", { NUMERO_EMERGENCIA: null, ENTIDAD_SISMOLOGICA: null })).toBeNull();
  });

  it("un placeholder desconocido hace que el texto no pase", () => {
    const c = aConsejo({ texto: { es: "Llama al {TELEFONO_DE_MI_TIO}." } });
    expect(motivoNoRenderizable(c, datos([c]))).toMatch(/placeholder desconocido/);
  });
});
