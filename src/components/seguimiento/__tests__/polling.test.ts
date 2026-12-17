import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { iniciarPolling, REFRESCO_MIN_MS, type DocumentoVisible } from "../polling";

function documentoFalso(estado = "visible") {
  let oyente: (() => void) | null = null;
  const doc: DocumentoVisible & { estado: string; emitir(): void } = {
    estado,
    get visibilityState() {
      return this.estado;
    },
    addEventListener: (_t, fn) => {
      oyente = fn;
    },
    removeEventListener: () => {
      oyente = null;
    },
    emitir() {
      oyente?.();
    },
  };
  return { doc, hayOyente: () => oyente !== null };
}

describe("iniciarPolling", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("refresca por intervalo con la pestaña visible", () => {
    const { doc } = documentoFalso();
    const refrescar = vi.fn();
    iniciarPolling({ documento: doc, refrescar, intervaloMs: 1000 });
    vi.advanceTimersByTime(3000);
    expect(refrescar).toHaveBeenCalledTimes(3);
  });

  it("NO refresca con la pestaña oculta", () => {
    const { doc } = documentoFalso("hidden");
    const refrescar = vi.fn();
    iniciarPolling({ documento: doc, refrescar, intervaloMs: 1000 });
    vi.advanceTimersByTime(5000);
    expect(refrescar).not.toHaveBeenCalled();
  });

  it("al volver a la pestaña refresca si pasó el mínimo, y no si fue hace poco", () => {
    const { doc } = documentoFalso("hidden");
    const refrescar = vi.fn();
    iniciarPolling({ documento: doc, refrescar, intervaloMs: 60_000 });
    vi.advanceTimersByTime(1000);
    doc.estado = "visible";
    doc.emitir();
    expect(refrescar).not.toHaveBeenCalled(); // 1 s < mínimo
    vi.advanceTimersByTime(REFRESCO_MIN_MS);
    doc.emitir();
    expect(refrescar).toHaveBeenCalledTimes(1);
  });

  it("detener cancela el intervalo y el oyente", () => {
    const { doc, hayOyente } = documentoFalso();
    const refrescar = vi.fn();
    const p = iniciarPolling({ documento: doc, refrescar, intervaloMs: 1000 });
    p.detener();
    vi.advanceTimersByTime(5000);
    expect(refrescar).not.toHaveBeenCalled();
    expect(hayOyente()).toBe(false);
  });
});
