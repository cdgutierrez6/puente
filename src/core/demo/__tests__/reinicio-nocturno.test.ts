import { describe, it, expect, vi } from "vitest";
import { ejecutarReinicioNocturno, type DependenciasReinicioNocturno } from "../reinicio-nocturno";
import { IncidenteRealActivoError, type ResumenDemo } from "../sembrar";

const RESUMEN: ResumenDemo & { casosEliminados: number } = {
  incidenteId: "id",
  casos: 40,
  items: 60,
  reclamosActivos: 1,
  hilos: 2,
  zonas: 8,
  casosEliminados: 12,
};

function deps(sobre: Partial<DependenciasReinicioNocturno> = {}): DependenciasReinicioNocturno {
  return {
    esModoDemo: () => true,
    passwordDemo: () => "una-clave-de-prueba-larga",
    restablecer: vi.fn().mockResolvedValue(RESUMEN),
    alFallar: vi.fn(),
    ...sobre,
  };
}

describe("ejecutarReinicioNocturno", () => {
  it("en demo restablece con la contraseña del entorno y devuelve el resumen", async () => {
    const d = deps();
    expect(await ejecutarReinicioNocturno(d)).toEqual({ estado: "ok", resumen: RESUMEN });
    expect(d.restablecer).toHaveBeenCalledWith("una-clave-de-prueba-larga");
  });

  it.each(["piloto", "produccion"])("fuera de demo (%s) NO borra nada: no se llama a restablecer ni se lee la contraseña", async () => {
    const passwordDemo = vi.fn(() => "x".repeat(20));
    const d = deps({ esModoDemo: () => false, passwordDemo });
    expect(await ejecutarReinicioNocturno(d)).toEqual({ estado: "no_disponible" });
    expect(d.restablecer).not.toHaveBeenCalled();
    expect(passwordDemo).not.toHaveBeenCalled();
  });

  it("sin DEMO_COORD_PASSWORD no restablece", async () => {
    const d = deps({ passwordDemo: () => undefined });
    expect(await ejecutarReinicioNocturno(d)).toEqual({ estado: "sin_password" });
    expect(d.restablecer).not.toHaveBeenCalled();
  });

  it("un incidente real activo se reporta aparte y no cuenta como avería", async () => {
    const d = deps({ restablecer: vi.fn().mockRejectedValue(new IncidenteRealActivoError()) });
    expect(await ejecutarReinicioNocturno(d)).toEqual({ estado: "incidente_real_activo" });
    expect(d.alFallar).not.toHaveBeenCalled();
  });

  it("cualquier otro error se registra y se devuelve como fallo sin propagar el mensaje", async () => {
    const err = new Error("postgres://u:clave@host/db");
    const d = deps({ restablecer: vi.fn().mockRejectedValue(err) });
    const r = await ejecutarReinicioNocturno(d);
    expect(r).toEqual({ estado: "fallo" });
    expect(JSON.stringify(r)).not.toContain("clave");
    expect(d.alFallar).toHaveBeenCalledWith(err);
  });
});
