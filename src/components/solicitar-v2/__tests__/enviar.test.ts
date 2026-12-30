import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { FLAGS_VULNERABILIDAD_VACIAS } from "../../../core/domain/enums";
import { solicitudSchema } from "../../../core/intake/schema";
import { problemasDeSolicitudDemo } from "../../../core/intake/demo";
import { CLAVE_SEGUIMIENTO as SEGUIMIENTO_FUENTE_UNICA, CLAVE_ULTIMO_CASO as ULTIMO_CASO_FUENTE_UNICA } from "@/lib/almacen-seguimiento";
import { componerTexto } from "../componerTexto";
import {
  CLAVE_SEGUIMIENTO,
  CLAVE_ULTIMO_CASO,
  armarCuerpo,
  enviarSolicitud,
  guardarCredenciales,
  ubicacionDeEstado,
} from "../enviar";
import { RESPUESTAS_INICIALES, type Respuestas } from "../respuestas";

const CLAVE = "clave-de-prueba-0123456789abcdef";

const listo: Respuestas = {
  ...RESPUESTAS_INICIALES,
  departamento: { tipo: "opcion", codigo: "05", nombre: "Antioquia" },
  municipio: { tipo: "opcion", codigo: "05001", nombre: "Medellín" },
  categorias: ["AGUA_POTABLE", "MEDICO"],
  personas: 3,
  vulnerabilidad: { ...FLAGS_VULNERABILIDAD_VACIAS, ninos: true },
  consentimiento: true,
};

function respuestaJson(status: number, cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
}

describe("INVARIANTE 1: en demo no se crea ni se guarda nada", () => {
  it("en modo demo NO se llama a fetch, ni con una solicitud completa", async () => {
    const fetchFn = vi.fn();
    const r = await enviarSolicitud(listo, { modoDemo: true, idempotencyKey: CLAVE, ubicacion: null, fetchFn });
    expect(r).toEqual({ tipo: "demo" });
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it("en demo tampoco se piden credenciales ni almacenamiento: el resultado no lleva datos de caso", async () => {
    const r = await enviarSolicitud(listo, { modoDemo: true, idempotencyKey: CLAVE, ubicacion: null, fetchFn: vi.fn() });
    expect(r).not.toHaveProperty("datos");
  });
});

describe("INVARIANTE 4: fuera de Colombia no se crea ningún caso", () => {
  it.each([
    [{ tipo: "opcion", codigo: "VE", nombre: "Venezuela" } as const],
    [{ tipo: "no-encuentro", referencia: "" } as const],
    [null],
  ])("país %j: no hay llamada a la red", async (pais) => {
    const fetchFn = vi.fn();
    for (const modoDemo of [false, true]) {
      const r = await enviarSolicitud({ ...listo, pais }, { modoDemo, idempotencyKey: CLAVE, ubicacion: null, fetchFn });
      expect(r).toEqual({ tipo: "no-enviado", motivo: "fuera-de-colombia" });
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe("no se envía lo incompleto", () => {
  it("sin municipio, sin necesidad o sin consentimiento: no hay llamada", async () => {
    const fetchFn = vi.fn();
    const casos: Array<[Respuestas, string]> = [
      [{ ...listo, municipio: null }, "sin-municipio"],
      [{ ...listo, categorias: [] }, "sin-necesidad"],
      [{ ...listo, consentimiento: false }, "sin-consentimiento"],
    ];
    for (const [r, motivo] of casos) {
      expect(await enviarSolicitud(r, { modoDemo: false, idempotencyKey: CLAVE, ubicacion: null, fetchFn })).toEqual({ tipo: "no-enviado", motivo });
    }
    expect(fetchFn).not.toHaveBeenCalled();
  });
});

describe("el POST es el mismo de siempre (criterio 1)", () => {
  it("va a POST /api/solicitudes con Idempotency-Key y un cuerpo que el esquema del servidor acepta", async () => {
    const fetchFn = vi.fn().mockResolvedValue(respuestaJson(201, { data: { casoId: "c1", prioridadNivel: "ALTO", categorias: [], fuenteTriage: "REGLAS", seguimientoToken: "t" } }));
    const r = await enviarSolicitud(listo, { modoDemo: false, idempotencyKey: CLAVE, ubicacion: { latitud: 6.2, longitud: -75.5, radioM: 30 }, fetchFn });
    expect(r.tipo).toBe("enviado");
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("/api/solicitudes");
    expect(init.method).toBe("POST");
    expect(init.headers["Idempotency-Key"]).toBe(CLAVE);
    const cuerpo = JSON.parse(init.body);
    expect(solicitudSchema.safeParse(cuerpo).success).toBe(true);
    expect(cuerpo).toMatchObject({ codMpio: "05001", viaIntake: "AUTO_REPORTE", canal: "WEB", consentimiento: true, latExacta: 6.2, lngExacta: -75.5 });
  });
  it("el texto sale de componerTexto con las selecciones, y nunca trae datos personales (pasa el filtro de demo del servidor)", () => {
    const c = armarCuerpo(listo, "05001", null);
    expect(c.texto).toBe(componerTexto({ categorias: listo.categorias, personas: 3, vulnerabilidad: listo.vulnerabilidad }));
    expect(problemasDeSolicitudDemo({ texto: c.texto } as never)).toEqual([]);
  });
  it("por otra persona = TERCERO y no exige consentimiento; el teléfono solo va si se escribió", () => {
    expect(armarCuerpo({ ...listo, porOtraPersona: true, consentimiento: false }, "05001", null).viaIntake).toBe("TERCERO");
    expect(armarCuerpo(listo, "05001", null).contacto).toBeUndefined();
    expect(armarCuerpo({ ...listo, telefono: "  3001234567 " }, "05001", null).contacto).toEqual({ telefono: "3001234567" });
    expect(armarCuerpo(listo, "05001", null).latExacta).toBeUndefined();
  });
  it("los errores del servidor se traducen igual que en el formulario escrito", async () => {
    const f422 = vi.fn().mockResolvedValue(respuestaJson(422, { error: "Municipio inválido" }));
    const e422 = await enviarSolicitud(listo, { modoDemo: false, idempotencyKey: CLAVE, ubicacion: null, fetchFn: f422 });
    expect(e422).toMatchObject({ tipo: "error", error: { reintentable: false } });
    const f503 = vi.fn().mockResolvedValue(respuestaJson(503, { error: "x" }));
    expect(await enviarSolicitud(listo, { modoDemo: false, idempotencyKey: CLAVE, ubicacion: null, fetchFn: f503 })).toMatchObject({ tipo: "error", error: { reintentable: true } });
    const caida = vi.fn().mockRejectedValue(new Error("sin red"));
    expect(await enviarSolicitud(listo, { modoDemo: false, idempotencyKey: CLAVE, ubicacion: null, fetchFn: caida })).toMatchObject({ tipo: "error", error: { reintentable: true } });
  });
});

describe("ubicacionDeEstado", () => {
  it("solo hay ubicación con una lectura lista y válida", () => {
    expect(ubicacionDeEstado({ fase: "inactiva" })).toBeNull();
    expect(ubicacionDeEstado({ fase: "buscando" })).toBeNull();
    const politica = { mostrarPin: false, mostrarRadio: false, pedirConfirmacion: false, caerASelects: true };
    expect(ubicacionDeEstado({ fase: "lista", resultado: { ok: false, motivo: "permiso-denegado", politica } })).toBeNull();
    expect(
      ubicacionDeEstado({
        fase: "lista",
        resultado: { ok: true, nivel: "precisa", coordenadas: { latitud: 1, longitud: 2 }, radioM: 20, politica },
      }),
    ).toEqual({ latitud: 1, longitud: 2, radioM: 20 });
  });
});

describe("credenciales del seguimiento", () => {
  it("se guardan con las MISMAS claves que usa el formulario escrito (ambos importan la fuente única)", () => {
    const fuenteV1 = readFileSync(join(__dirname, "../../solicitar/FormularioSolicitud.tsx"), "utf8");
    expect(fuenteV1).toMatch(/import \{[^}]*CLAVE_ULTIMO_CASO[^}]*\} from "@\/lib\/almacen-seguimiento"/);
    expect(fuenteV1).toMatch(/import \{[^}]*CLAVE_SEGUIMIENTO[^}]*\} from "@\/lib\/almacen-seguimiento"/);
    expect(CLAVE_ULTIMO_CASO).toBe(ULTIMO_CASO_FUENTE_UNICA);
    expect(CLAVE_SEGUIMIENTO).toBe(SEGUIMIENTO_FUENTE_UNICA);
  });
  it("guarda caso y enlace; sin enlace solo el caso; un almacén roto no lanza", () => {
    const setItem = vi.fn();
    guardarCredenciales({ casoId: "c", prioridadNivel: "x", categorias: [], fuenteTriage: "x", seguimientoToken: "t" }, { setItem });
    expect(setItem).toHaveBeenCalledWith(CLAVE_ULTIMO_CASO, "c");
    expect(setItem).toHaveBeenCalledWith(CLAVE_SEGUIMIENTO, "t");
    const solo = vi.fn();
    guardarCredenciales({ casoId: "c", prioridadNivel: "x", categorias: [], fuenteTriage: "x" }, { setItem: solo });
    expect(solo).toHaveBeenCalledTimes(1);
    expect(() => guardarCredenciales({ casoId: "c", prioridadNivel: "x", categorias: [], fuenteTriage: "x" }, { setItem: () => { throw new Error("lleno"); } })).not.toThrow();
  });
});

describe("sin datos reales, con envío de ejemplo encendido", () => {
  it("envía una solicitud sin teléfono ni coordenadas aunque el estado los traiga", async () => {
    const respuestas = {
      ...RESPUESTAS_INICIALES,
      municipio: { tipo: "opcion" as const, codigo: "66001", nombre: "Pereira" },
      categorias: ["AGUA_POTABLE" as const],
      consentimiento: true,
      porOtraPersona: true,
      telefono: "3001234567",
    };
    const fetchFn = vi.fn(async () => Response.json({ data: { casoId: "c1", prioridadNivel: "MEDIO", categorias: [], fuenteTriage: "REGLAS" } }, { status: 201 }));
    const r = await enviarSolicitud(respuestas, {
      modoDemo: true,
      enviaEjemplo: true,
      idempotencyKey: "k".repeat(36),
      ubicacion: { latitud: 4.8, longitud: -75.7, radioM: 10 },
      fetchFn,
    });
    expect(r.tipo).toBe("enviado");
    const cuerpo = JSON.parse((fetchFn.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(cuerpo.viaIntake).toBe("AUTO_REPORTE");
    expect(cuerpo).not.toHaveProperty("contacto");
    expect(cuerpo).not.toHaveProperty("latExacta");
    expect(cuerpo).not.toHaveProperty("lngExacta");
  });
});
