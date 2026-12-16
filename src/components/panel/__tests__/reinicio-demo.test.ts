import { describe, it, expect, vi } from "vitest";
import {
  ejecutarReinicioDemo,
  MENSAJE_REINICIO_FALLO,
  MENSAJE_REINICIO_NO_DISPONIBLE,
  MENSAJE_REINICIO_RECIENTE,
  MENSAJE_REINICIO_SIN_PERMISO,
  type DependenciasReinicio,
} from "../reinicio-demo";

function deps(parcial: Partial<DependenciasReinicio> = {}): DependenciasReinicio {
  return {
    esModoDemo: () => true,
    usuario: async () => ({ rol: "COORDINADOR" }),
    hayCupo: async () => true,
    passwordDemo: () => "clave-de-ejemplo-larga",
    restablecer: vi.fn(async () => {}),
    alFallar: vi.fn(),
    ...parcial,
  };
}

describe("ejecutarReinicioDemo", () => {
  it("en demo, con coordinador y cupo: reinicia", async () => {
    const d = deps();
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: true });
    expect(d.restablecer).toHaveBeenCalledWith("clave-de-ejemplo-larga");
  });

  it.each(["piloto", "produccion"])("fuera de demo (%s) NO borra nada ni mira la sesión", async () => {
    const usuario = vi.fn();
    const d = deps({ esModoDemo: () => false, usuario });
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: false, error: MENSAJE_REINICIO_NO_DISPONIBLE });
    expect(d.restablecer).not.toHaveBeenCalled();
    expect(usuario).not.toHaveBeenCalled();
  });

  it("sin sesión: rechaza", async () => {
    const d = deps({ usuario: async () => null });
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: false, error: MENSAJE_REINICIO_SIN_PERMISO });
    expect(d.restablecer).not.toHaveBeenCalled();
  });

  it("un voluntario no puede reiniciar", async () => {
    const d = deps({ usuario: async () => ({ rol: "VOLUNTARIO" }) });
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: false, error: MENSAJE_REINICIO_SIN_PERMISO });
    expect(d.restablecer).not.toHaveBeenCalled();
  });

  it("sin cupo (o limitador caído, que falla cerrado): no reinicia", async () => {
    const d = deps({ hayCupo: async () => false });
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: false, error: MENSAJE_REINICIO_RECIENTE });
    expect(d.restablecer).not.toHaveBeenCalled();
  });

  it("sin DEMO_COORD_PASSWORD: no reinicia y lo registra", async () => {
    const d = deps({ passwordDemo: () => undefined });
    expect(await ejecutarReinicioDemo(d)).toEqual({ ok: false, error: MENSAJE_REINICIO_NO_DISPONIBLE });
    expect(d.alFallar).toHaveBeenCalled();
    expect(d.restablecer).not.toHaveBeenCalled();
  });

  it("si el reseteo falla: error genérico y el detalle va al log, no al usuario", async () => {
    const d = deps({ restablecer: async () => { throw new Error("relation caso_contacto does not exist"); } });
    const r = await ejecutarReinicioDemo(d);
    expect(r).toEqual({ ok: false, error: MENSAJE_REINICIO_FALLO });
    expect(JSON.stringify(r)).not.toContain("caso_contacto");
    expect(d.alFallar).toHaveBeenCalledOnce();
  });
});
