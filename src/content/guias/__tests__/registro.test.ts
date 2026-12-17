import { describe, expect, it } from "vitest";
import { TIPOS_INCIDENTE } from "@/core/domain/enums";
import { FUENTES, urlsParaVerificar } from "../fuentes";
import { REVISIONES } from "../revisiones";
import { CONSEJOS_REGISTRADOS, DATOS_REGISTRADOS, resolverConsejos } from "../resolver";
import { AVISO_NO_OFICIAL_DEL_PAIS, AVISO_PENDIENTE_REVISION, FASES_CONSEJO } from "../tipos";
import { aConsejo, aFuente, datosValidos, firmar, grupoDeCinco, HOY, ROLES_BASE } from "./fixtures";
import { validarRegistro } from "./validar-registro";

const validar = (d: Parameters<typeof validarRegistro>[0], release = false) => validarRegistro(d, { hoy: HOY, release });

describe("el registro REAL de guías (build roja)", () => {
  it("cumple todas las invariantes", () => {
    const { errores } = validar(DATOS_REGISTRADOS, true);
    expect(errores).toEqual([]);
  });

  it("entrega 0 consejos `publicada`: sin firma humana no hay publicación (T10.4)", () => {
    // Cuando exista la primera firma real, ESTE test se edita a propósito en el mismo PR.
    expect(CONSEJOS_REGISTRADOS.filter((c) => c.estado === "publicada")).toEqual([]);
    expect(REVISIONES).toEqual([]);
  });

  it("solo `publicada_provisional` puede mostrarse sin firma, y solo la tarjeta de atrapado", () => {
    for (const c of CONSEJOS_REGISTRADOS.filter((x) => x.estado === "publicada_provisional")) {
      expect(c.fase).toBe("atrapado");
      expect(c.prioridad).toBe("VIDA");
    }
  });

  it("toda amenaza sin consejo publicado responde 'Pendiente de revisión' en cada fase", () => {
    for (const amenaza of TIPOS_INCIDENTE) {
      for (const fase of FASES_CONSEJO) {
        const r = resolverConsejos(amenaza, fase, { pais: "CO", idioma: "es", hoy: HOY });
        if (r.estado === "pendiente") expect(r.aviso).toBe(AVISO_PENDIENTE_REVISION);
      }
    }
  });

  it("los ids de fuentes y las URLs para el job semanal son únicos", () => {
    expect(new Set(FUENTES.map((f) => f.id)).size).toBe(FUENTES.length);
    expect(urlsParaVerificar()).toEqual([...new Set(urlsParaVerificar())]);
  });
});

describe("el validador SÍ falla ante cada violación (un validador que no falla no protege)", () => {
  it("acepta un grupo válido de cinco", () => {
    expect(validar(grupoDeCinco()).errores).toEqual([]);
  });

  it("inv. 1: VIDA publicada sin fuente primaria", () => {
    const d = grupoDeCinco();
    const e = validar({ ...d, fuentes: [aFuente({ tipo: "secundaria" })] }).errores;
    expect(e.some((m) => m.includes("sin fuente primaria"))).toBe(true);
  });

  it("inv. 2: sin firmas, o con firma de un texto que ya cambió", () => {
    const d = grupoDeCinco();
    expect(validar({ ...d, revisiones: [] }).errores.some((m) => m.includes("faltan firmas"))).toBe(true);
    const editado = { ...d, consejos: d.consejos.map((c, i) => (i === 0 ? { ...c, texto: { es: "Texto cambiado después de firmar." } } : c)) };
    expect(validar(editado).errores.some((m) => m.includes("faltan firmas"))).toBe(true);
  });

  it("inv. 3: certeza C o D publicada", () => {
    const d = grupoDeCinco();
    const e = validar({ ...d, consejos: d.consejos.map((c, i) => (i === 0 ? { ...c, certeza: "C" as const } : c)) }).errores;
    expect(e.some((m) => m.includes("certeza C"))).toBe(true);
  });

  it("inv. 4: menos de 5 o más de 8 visibles por grupo", () => {
    const d = grupoDeCinco();
    expect(validar({ ...d, consejos: d.consejos.slice(0, 4) }).errores.some((m) => m.includes("inv. 4"))).toBe(true);
    const nueve = [...d.consejos, ...[6, 7, 8, 9].map((n) => aConsejo({ id: `sismo.durante.prueba-${n}`, orden: n }))];
    const rev = nueve.flatMap((c) => firmar(c, ROLES_BASE));
    expect(validar({ ...d, consejos: nueve, revisiones: rev }).errores.some((m) => m.includes("inv. 4"))).toBe(true);
  });

  it("inv. 5: números literales en el texto (también de borradores)", () => {
    const c = aConsejo({ estado: "borrador", texto: { es: "Llama al 123 ahora." } });
    expect(validar({ consejos: [c], revisiones: [], fuentes: [aFuente()] }).errores.some((m) => m.includes("número literal"))).toBe(true);
  });

  it("inv. 6, b, c: lista negra y cifras de tiempo", () => {
    for (const texto of ["La ayuda en camino llegará pronto.", "Tienes 72 horas.", "Bebe agua despacio.", "Pinta una V en la pared."]) {
      const c = aConsejo({ estado: "borrador", texto: { es: texto } });
      expect(validar({ consejos: [c], revisiones: [], fuentes: [aFuente()] }).errores.length, texto).toBeGreaterThan(0);
    }
  });

  it("inv. 8: revisión vencida es advertencia, y error en release para VIDA", () => {
    const c = aConsejo({ proximaRevision: "2026-12-10" });
    const d = { consejos: [c], revisiones: firmar(c, ROLES_BASE), fuentes: [aFuente()] };
    expect(validar(d).advertencias.some((m) => m.includes("vencida"))).toBe(true);
    expect(validar(d, true).errores.some((m) => m.includes("vencida"))).toBe(true);
  });

  it("proximaRevision no puede exceder el plazo de su prioridad (VIDA = 6 meses)", () => {
    const c = aConsejo({ estado: "borrador", proximaRevision: "2027-09-01" });
    expect(validar({ consejos: [c], revisiones: [], fuentes: [aFuente()] }).errores.some((m) => m.includes("plazo"))).toBe(true);
  });

  it("inv. 9: un consejo global que depende del país se sirve con el aviso 'no es oficial'", () => {
    const { consejo } = datosValidos({ ambito: { pais: "global" }, dependePais: true });
    const d = grupoDeCinco({ ambito: { pais: "global" }, dependePais: true });
    const r = resolverConsejos(consejo.amenaza, consejo.fase, { pais: "CO", idioma: "es", hoy: HOY }, d);
    expect(r.estado).toBe("publicada");
    if (r.estado === "publicada") for (const c of r.consejos) expect(c.avisos).toContain(AVISO_NO_OFICIAL_DEL_PAIS);
  });

  it("inv. 11: una amenaza que no es TipoIncidente", () => {
    const c = { ...aConsejo({ estado: "borrador" }), amenaza: "MARTE" as never };
    expect(validar({ consejos: [c], revisiones: [], fuentes: [aFuente()] }).errores.some((m) => m.includes("inv. 11"))).toBe(true);
  });

  it("inv. e: fuente fuera de la lista blanca, http, o referencia sin registrar", () => {
    const base = grupoDeCinco();
    expect(validar({ ...base, fuentes: [aFuente({ url: "https://blog-cualquiera.com/x" })] }).errores.some((m) => m.includes("lista blanca"))).toBe(true);
    expect(validar({ ...base, fuentes: [aFuente({ url: "http://www.ready.gov/x" })] }).errores.some((m) => m.includes("https"))).toBe(true);
    expect(validar({ ...base, fuentes: [] }).errores.some((m) => m.includes("no registrada"))).toBe(true);
  });

  it("ids repetidos, retirada sin motivo y firmas huérfanas o duplicadas", () => {
    const c = aConsejo({ estado: "retirada" });
    const d = { consejos: [c, c], revisiones: [...firmar(c, ["contenido"]), ...firmar({ ...c, id: "otro.id.x" }, ["contenido"])], fuentes: [aFuente()] };
    const e = validar(d).errores.join("\n");
    expect(e).toContain("id repetido");
    expect(e).toContain("sin retiradoMotivo");
    expect(e).toContain("el consejo no existe");
  });

  it("un consejo con `bloqueos` o en borrador no cuenta como visible", () => {
    const d = grupoDeCinco();
    const bloqueado = { ...d, consejos: d.consejos.map((c, i) => (i === 0 ? { ...c, bloqueos: ["MEDICO" as const] } : c)) };
    // al bloquear uno, el grupo baja a 4 visibles → rompe inv. 4: el bloqueo no se cuela
    expect(validar(bloqueado).errores.some((m) => m.includes("inv. 4"))).toBe(true);
  });
});
