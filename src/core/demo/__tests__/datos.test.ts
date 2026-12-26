import { describe, it, expect } from "vitest";
import fc from "fast-check";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { UMBRAL_K_ANONIMATO } from "../../zones/contract";
import { ID_CASO_EJEMPLO, IDS_MENSAJES_CASO_EJEMPLO, PREFIJO_EJEMPLO, esTelefonoFicticio } from "../constantes";
import { MUNICIPIOS_DEMO, construirDatosDemo } from "../datos";

const AHORA = new Date("2026-12-15T12:00:00.000Z");
const datos = construirDatosDemo(AHORA);
// Cada corrida construye ~100 filas y hashea un token: 25 casos bastan para la propiedad.
const CORRIDAS = { numRuns: 25 };

describe("construirDatosDemo — contenido", () => {
  it("tiene unos 40 casos en 8-10 municipios, cada uno con 5 o más (piso de k-anonimato)", () => {
    expect(datos.casos.length).toBeGreaterThanOrEqual(40);
    expect(datos.casos.length).toBeLessThanOrEqual(50);
    const porMpio = new Map<string, number>();
    for (const c of datos.casos) porMpio.set(c.codMpio, (porMpio.get(c.codMpio) ?? 0) + 1);
    expect(porMpio.size).toBeGreaterThanOrEqual(8);
    expect(porMpio.size).toBeLessThanOrEqual(10);
    for (const n of porMpio.values()) expect(n).toBeGreaterThanOrEqual(UMBRAL_K_ANONIMATO);
  });

  it("los conteos declarados por municipio coinciden con los casos generados", () => {
    for (const m of MUNICIPIOS_DEMO) {
      expect(datos.casos.filter((c) => c.codMpio === m.codDane)).toHaveLength(m.casos);
    }
  });

  it("mezcla los cuatro niveles de prioridad, las tres verificaciones y ambas vías", () => {
    expect(new Set(datos.casos.map((c) => c.prioridadNivel))).toEqual(new Set(["CRITICO", "ALTO", "MEDIO", "INFORMATIVO"]));
    expect(new Set(datos.casos.map((c) => c.estadoVerificacion))).toEqual(new Set(["NO_VERIFICADO", "VERIFICADO", "DISPUTADO"]));
    expect(new Set(datos.casos.map((c) => c.viaIntake))).toEqual(new Set(["AUTO_REPORTE", "TERCERO"]));
  });

  it("mezcla estados de item y la mayoría sigue abierta (NUEVO)", () => {
    const estados = datos.items.map((i) => i.estado);
    expect(new Set(estados).size).toBeGreaterThanOrEqual(6);
    expect(estados.filter((e) => e === "NUEVO").length).toBeGreaterThan(estados.length / 3);
  });

  it("incluye casos frescos y desactualizados (para mostrar la frescura)", () => {
    const vencidos = datos.casos.filter((c) => c.caducaEn < AHORA).length;
    expect(vencidos).toBeGreaterThan(0);
    expect(vencidos).toBeLessThan(datos.casos.length / 2);
  });

  it("tiene exactamente 1 reclamo ACTIVO, 2 hilos y solo ese item en progreso", () => {
    expect(datos.reclamos.filter((r) => r.estado === "ACTIVO")).toHaveLength(1);
    expect(datos.hilos).toHaveLength(2);
    const activo = datos.reclamos.find((r) => r.estado === "ACTIVO")!;
    expect(datos.items.filter((i) => i.estado === "EN_PROGRESO").map((i) => i.id)).toEqual([activo.itemId]);
    expect(datos.items.some((i) => (i.estado as string) === "ASIGNADO")).toBe(false);
  });

  it("el hilo abierto cuelga del reclamo activo y del caso del recorrido, con mensajes de ambos lados", () => {
    const abierto = datos.hilos.find((h) => h.estado === "ABIERTA")!;
    const activo = datos.reclamos.find((r) => r.estado === "ACTIVO")!;
    expect(abierto.reclamoId).toBe(activo.id);
    expect(abierto.casoId).toBe(datos.casoRecorridoId);
    expect(new Set(abierto.mensajes.map((m) => m.emisor))).toEqual(new Set(["SISTEMA", "ORG", "VICTIMA"]));
  });

  it("los mensajes sembrados de ese hilo son exactamente los que publica el enlace del ejemplo", () => {
    const abierto = datos.hilos.find((h) => h.estado === "ABIERTA")!;
    expect(new Set(abierto.mensajes.map((m) => m.id))).toEqual(IDS_MENSAJES_CASO_EJEMPLO);
    expect(datos.casoRecorridoId).toBe(ID_CASO_EJEMPLO);
  });

  it("solo el caso del recorrido tiene credencial de seguimiento, y es un AUTO_REPORTE con consentimiento", () => {
    const conToken = datos.casos.filter((c) => c.seguimientoTokenHash !== null);
    expect(conToken.map((c) => c.id)).toEqual([datos.casoRecorridoId]);
    expect(conToken[0].viaIntake).toBe("AUTO_REPORTE");
    expect(conToken[0].consentimiento).not.toBeNull();
    expect(conToken[0].seguimientoTokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("todo AUTO_REPORTE lleva consentimiento vigente y todo TERCERO no", () => {
    for (const c of datos.casos) {
      if (c.viaIntake === "AUTO_REPORTE") expect(c.consentimiento!.expiraEn.getTime()).toBeGreaterThan(AHORA.getTime());
      else expect(c.consentimiento).toBeNull();
    }
  });

  it("las referencias entre entidades son consistentes y los ids únicos", () => {
    const idsCaso = new Set(datos.casos.map((c) => c.id));
    expect(idsCaso.size).toBe(datos.casos.length);
    expect(new Set(datos.items.map((i) => i.id)).size).toBe(datos.items.length);
    for (const i of datos.items) expect(idsCaso.has(i.casoId)).toBe(true);
    const idsItem = new Set(datos.items.map((i) => i.id));
    for (const r of datos.reclamos) expect(idsItem.has(r.itemId)).toBe(true);
    const idsReclamo = new Set(datos.reclamos.map((r) => r.id));
    for (const h of datos.hilos) expect(idsReclamo.has(h.reclamoId)).toBe(true);
  });
});

describe("construirDatosDemo — invariantes (propiedad, para cualquier instante)", () => {
  const instante = fc.date({ min: new Date("2020-01-01"), max: new Date("2060-01-01"), noInvalidDate: true });

  it("es determinista: la misma `ahora` produce exactamente los mismos datos", () => {
    fc.assert(fc.property(instante, (t) => JSON.stringify(construirDatosDemo(t)) === JSON.stringify(construirDatosDemo(new Date(t)))), CORRIDAS);
  });

  it("todos los teléfonos sembrados pertenecen al rango ficticio y no se repiten", () => {
    fc.assert(
      fc.property(instante, (t) => {
        const telefonos = construirDatosDemo(t).casos.map((c) => c.contacto.telefono);
        return telefonos.every(esTelefonoFicticio) && new Set(telefonos).size === telefonos.length;
      }),
      CORRIDAS,
    );
  });

  it("todo texto visible lleva el prefijo [Ejemplo]", () => {
    fc.assert(
      fc.property(instante, (t) => {
        const d = construirDatosDemo(t);
        const textos = [
          ...d.casos.flatMap((c) => [c.resumenPublico, c.contacto.nombre, c.contacto.direccionExacta, c.contacto.textoOriginal]),
          ...d.items.map((i) => i.descripcion),
          ...d.hilos.flatMap((h) => h.mensajes.map((m) => m.cuerpo)),
        ];
        return textos.every((x) => x.startsWith(PREFIJO_EJEMPLO));
      }),
      CORRIDAS,
    );
  });

  it("las coordenadas exactas quedan cerca del municipio (no se inventan puntos fuera de él)", () => {
    for (const c of datos.casos) {
      const m = MUNICIPIOS_DEMO.find((x) => x.codDane === c.codMpio)!;
      expect(Math.abs(c.contacto.latExacta - m.lat)).toBeLessThan(0.02);
      expect(Math.abs(c.contacto.lngExacta - m.lng)).toBeLessThan(0.02);
    }
  });
});

describe("regresión: sin contraseña fija en el repo", () => {
  // El literal se arma por partes para que ESTE archivo no sea la excepción que lo contiene.
  const LITERAL = ["puente", "demo", "2026"].join("-");
  const raiz = join(__dirname, "..", "..", "..", "..");

  function archivos(dir: string): string[] {
    return readdirSync(dir).flatMap((nombre) => {
      const ruta = join(dir, nombre);
      return statSync(ruta).isDirectory() ? archivos(ruta) : [ruta];
    });
  }

  it("ningún archivo de prisma/ ni de src/ contiene la contraseña demo histórica", () => {
    const fuentes = [...archivos(join(raiz, "prisma")), ...archivos(join(raiz, "src"))].filter(
      (f) => /\.(ts|tsx|sql|md|json)$/.test(f) && !f.includes("migrations"),
    );
    expect(fuentes.length).toBeGreaterThan(50);
    expect(fuentes.filter((f) => readFileSync(f, "utf8").includes(LITERAL))).toEqual([]);
  });
});
