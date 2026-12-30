import { describe, it, expect, beforeEach, vi } from "vitest";

const m = vi.hoisted(() => {
  class CoordinacionErrorFalso extends Error {
    constructor(readonly codigo: string) {
      super(codigo);
    }
  }
  class AprobacionErrorFalso extends Error {}
  return {
    CoordinacionErrorFalso,
    AprobacionErrorFalso,
    sesionVigente: vi.fn(),
    puedeOperar: vi.fn(),
    computarIndicesZona: vi.fn(),
    aprobarOrganizacion: vi.fn(),
    revocarOrganizacion: vi.fn(),
    reclamarItem: vi.fn(),
    completarItem: vi.fn(),
    liberarItem: vi.fn(),
    esModoDemo: vi.fn(),
    revalidatePath: vi.fn(),
  };
});
const { CoordinacionErrorFalso, AprobacionErrorFalso } = m;

vi.mock("@/lib/modo", () => ({ esModoDemo: m.esModoDemo }));
vi.mock("next/cache", () => ({ revalidatePath: m.revalidatePath }));
vi.mock("@/lib/auth", () => ({ signOut: vi.fn() }));
vi.mock("@/lib/usuario-vigente", () => ({ sesionVigente: m.sesionVigente }));
vi.mock("@/core/zones/computo", () => ({
  computarIndicesZona: m.computarIndicesZona,
}));
vi.mock("@/core/organizaciones/aprobacion", () => ({
  aprobarOrganizacion: m.aprobarOrganizacion,
  revocarOrganizacion: m.revocarOrganizacion,
  AprobacionError: m.AprobacionErrorFalso,
}));
// rolSuficiente es la regla REAL; solo se sustituye la parte que toca la BD.
vi.mock("@/core/organizaciones/permisos", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/core/organizaciones/permisos")>()),
  puedeOperar: m.puedeOperar,
}));
vi.mock("@/core/coordinacion/servicio", () => ({
  CoordinacionError: m.CoordinacionErrorFalso,
  reclamarItem: m.reclamarItem,
  completarItem: m.completarItem,
  liberarItem: m.liberarItem,
  verificarCaso: vi.fn(),
  descartarItem: vi.fn(),
  marcarEnProgreso: vi.fn(),
}));

import {
  computarZonasConResultado,
  computarZonasAccion,
  aprobarOrgConResultado,
  revocarOrgConResultado,
  reclamarConResultado,
  completarConResultado,
  liberarConResultado,
} from "../acciones";
import {
  MENSAJE_ERROR_GENERICO,
  MENSAJE_SIN_SESION,
  MENSAJE_ROL_INSUFICIENTE,
  MENSAJE_ORG_NO_APROBADA,
} from "../mensajes-accion";

const coordinador = { id: "c1", rol: "COORDINADOR", organizacionId: "o1" };
const voluntarioPendiente = {
  id: "v1",
  rol: "VOLUNTARIO",
  organizacionId: "o-pendiente",
};

function form(campos: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  m.puedeOperar.mockResolvedValue(true);
  m.sesionVigente.mockResolvedValue(coordinador);
});

describe("sesión: la BD manda", () => {
  it("usuario suspendido (sesionVigente = null) no puede ejecutar ninguna acción", async () => {
    m.sesionVigente.mockResolvedValue(null);
    expect(await reclamarConResultado(form({ itemId: "i" }))).toEqual({
      ok: false,
      error: MENSAJE_SIN_SESION,
    });
    expect(await computarZonasConResultado()).toEqual({
      ok: false,
      error: MENSAJE_SIN_SESION,
    });
    expect(
      await aprobarOrgConResultado(form({ orgId: "o", nivel: "BASICA" })),
    ).toEqual({
      ok: false,
      error: MENSAJE_SIN_SESION,
    });
    expect(m.reclamarItem).not.toHaveBeenCalled();
    expect(m.aprobarOrganizacion).not.toHaveBeenCalled();
  });

  it("coordinador degradado a VOLUNTARIO en BD pierde la acción de coordinación en la misma petición", async () => {
    m.sesionVigente.mockResolvedValue({ ...coordinador, rol: "VOLUNTARIO" });
    expect(await revocarOrgConResultado(form({ orgId: "o" }))).toEqual({
      ok: false,
      error: MENSAJE_ROL_INSUFICIENTE,
    });
    expect(m.revocarOrganizacion).not.toHaveBeenCalled();
  });

  it("rol desconocido (fila corrupta) falla cerrado", async () => {
    m.sesionVigente.mockResolvedValue({ ...coordinador, rol: "SUPERUSUARIO" });
    expect(await computarZonasConResultado()).toEqual({
      ok: false,
      error: MENSAJE_ROL_INSUFICIENTE,
    });
  });
});

describe("computarZonasAccion exige COORDINADOR", () => {
  it("un VOLUNTARIO de org pendiente es rechazado y no se calcula nada", async () => {
    m.sesionVigente.mockResolvedValue(voluntarioPendiente);
    expect(await computarZonasConResultado()).toEqual({
      ok: false,
      error: MENSAJE_ROL_INSUFICIENTE,
    });
    expect(m.computarIndicesZona).not.toHaveBeenCalled();
  });

  it("un COORDINADOR calcula y se revalida /panel/zonas", async () => {
    expect(await computarZonasConResultado()).toEqual({ ok: true });
    expect(m.computarIndicesZona).toHaveBeenCalledOnce();
    expect(m.revalidatePath).toHaveBeenCalledWith("/panel/zonas");
  });

  it("la variante para <form> LANZA en vez de devolver el fallo", async () => {
    m.sesionVigente.mockResolvedValue(voluntarioPendiente);
    await expect(computarZonasAccion()).rejects.toThrow(
      MENSAJE_ROL_INSUFICIENTE,
    );
  });
});

describe("aprobar / revocar pasan el actorId", () => {
  it("aprobar", async () => {
    const r = await aprobarOrgConResultado(
      form({ orgId: "o9", nivel: "BASICA" }),
    );
    expect(r).toEqual({ ok: true });
    expect(m.aprobarOrganizacion).toHaveBeenCalledWith("o9", "BASICA", {
      actorId: "c1",
    });
  });

  it("revocar", async () => {
    await revocarOrgConResultado(form({ orgId: "o9" }));
    expect(m.revocarOrganizacion).toHaveBeenCalledWith("o9", { actorId: "c1" });
  });

  it("nivel fuera de la allowlist se rechaza sin llamar al core", async () => {
    const r = await aprobarOrgConResultado(
      form({ orgId: "o9", nivel: "ADMIN" }),
    );
    expect(r.ok).toBe(false);
    expect(m.aprobarOrganizacion).not.toHaveBeenCalled();
  });

  it("AprobacionError (regla de negocio) se traduce a su mensaje, no a un 500", async () => {
    m.aprobarOrganizacion.mockRejectedValue(
      new AprobacionErrorFalso(
        "Una organización no puede aprobarse a sí misma.",
      ),
    );
    expect(
      await aprobarOrgConResultado(form({ orgId: "o1", nivel: "BASICA" })),
    ).toEqual({
      ok: false,
      error: "Una organización no puede aprobarse a sí misma.",
    });
  });
});

describe("errores genéricos: nunca err.message crudo", () => {
  it("un error inesperado llega como texto genérico y sin filtrar el detalle", async () => {
    m.completarItem.mockRejectedValue(
      new Error('Invalid prisma.reclamo.update() telefono="3001234567"'),
    );
    const r = await completarConResultado(form({ reclamoId: "r1" }));
    expect(r).toEqual({ ok: false, error: MENSAJE_ERROR_GENERICO });
    expect(JSON.stringify(r)).not.toContain("3001234567");
  });

  it("org no aprobada: mensaje propio, no genérico", async () => {
    m.sesionVigente.mockResolvedValue(voluntarioPendiente);
    m.puedeOperar.mockResolvedValue(false);
    expect(await completarConResultado(form({ reclamoId: "r1" }))).toEqual({
      ok: false,
      error: MENSAJE_ORG_NO_APROBADA,
    });
    expect(m.completarItem).not.toHaveBeenCalled();
  });

  it("un fallo no revalida la vista", async () => {
    m.completarItem.mockRejectedValue(new Error("x"));
    await completarConResultado(form({ reclamoId: "r1" }));
    expect(m.revalidatePath).not.toHaveBeenCalled();
  });
});

describe("reclamar: conflicto esperado", () => {
  it("YA_RECLAMADO se trata como éxito (la vista mostrará el estado real)", async () => {
    m.reclamarItem.mockRejectedValue(
      new CoordinacionErrorFalso("YA_RECLAMADO"),
    );
    expect(await reclamarConResultado(form({ itemId: "i1" }))).toEqual({
      ok: true,
    });
    expect(m.revalidatePath).toHaveBeenCalledWith("/panel");
  });

  it("otro código de CoordinacionError es un fallo", async () => {
    m.reclamarItem.mockRejectedValue(new CoordinacionErrorFalso("OTRO"));
    expect(await reclamarConResultado(form({ itemId: "i1" }))).toEqual({
      ok: false,
      error: MENSAJE_ERROR_GENERICO,
    });
  });
});

describe("nota al liberar un caso", () => {
  it.each([
    ["sin datos reales", true, null],
    ["con datos reales", false, "volvemos mañana"],
  ])("%s se guarda lo que toca", async (_n, demo, guardada) => {
    m.esModoDemo.mockReturnValue(demo);
    m.sesionVigente.mockResolvedValue(coordinador);
    m.puedeOperar.mockResolvedValue(true);
    expect(await liberarConResultado(form({ reclamoId: "r1", notas: "volvemos mañana" }))).toEqual({ ok: true });
    expect(m.liberarItem).toHaveBeenCalledWith("r1", guardada, expect.anything());
  });
});
