import { describe, it, expect } from "vitest";
import type { LimitadorTasa } from "../ratelimit";

/**
 * Contrato común de todo adaptador de `LimitadorTasa`. Lo ejecutan el adaptador en memoria (unit)
 * y el de Postgres (integración): si divergen, un test de aquí lo delata en vez de descubrirlo
 * producción.
 */
export interface BancoLimitador {
  limitador: LimitadorTasa;
  /** Adelanta el reloj del banco `ms` milisegundos (reloj simulado o corrimiento de filas en BD). */
  avanzar(ms: number): Promise<void>;
}

export function contratoLimitador(nombre: string, crear: () => Promise<BancoLimitador>): void {
  describe(`contrato LimitadorTasa: ${nombre}`, () => {
    it("permite hasta el máximo, descuenta restantes y luego bloquea", async () => {
      const { limitador } = await crear();
      const claves = `c-${Math.random()}`;
      const r1 = await limitador.consumir(claves, 3, 60_000);
      const r2 = await limitador.consumir(claves, 3, 60_000);
      const r3 = await limitador.consumir(claves, 3, 60_000);
      const r4 = await limitador.consumir(claves, 3, 60_000);
      expect([r1, r2, r3].map((r) => r.permitido)).toEqual([true, true, true]);
      expect([r1, r2, r3].map((r) => r.restantes)).toEqual([2, 1, 0]);
      expect(r4.permitido).toBe(false);
      expect(r4.restantes).toBe(0);
    });

    it("la ventana no se mueve mientras está vigente", async () => {
      const { limitador } = await crear();
      const clave = `c-${Math.random()}`;
      const primera = await limitador.consumir(clave, 5, 60_000);
      const segunda = await limitador.consumir(clave, 5, 60_000);
      expect(segunda.reinicioEn).toBe(primera.reinicioEn);
    });

    it("reinicia el conteo al vencer la ventana", async () => {
      const { limitador, avanzar } = await crear();
      const clave = `c-${Math.random()}`;
      await limitador.consumir(clave, 1, 60_000);
      expect((await limitador.consumir(clave, 1, 60_000)).permitido).toBe(false);
      await avanzar(60_001);
      const tras = await limitador.consumir(clave, 1, 60_000);
      expect(tras.permitido).toBe(true);
      expect(tras.restantes).toBe(0);
    });

    it("aísla las claves entre sí", async () => {
      const { limitador } = await crear();
      const a = `a-${Math.random()}`;
      const b = `b-${Math.random()}`;
      await limitador.consumir(a, 1, 60_000);
      expect((await limitador.consumir(a, 1, 60_000)).permitido).toBe(false);
      expect((await limitador.consumir(b, 1, 60_000)).permitido).toBe(true);
    });

    it("trata una clave hostil como dato, no como SQL", async () => {
      const { limitador } = await crear();
      const clave = `x'); DROP TABLE rate_limit;-- ${Math.random()}`;
      expect((await limitador.consumir(clave, 2, 60_000)).permitido).toBe(true);
      expect((await limitador.consumir(clave, 2, 60_000)).permitido).toBe(true);
      expect((await limitador.consumir(clave, 2, 60_000)).permitido).toBe(false);
    });

    it("concurrencia: 50 consumir() en paralelo con máximo 10 permiten EXACTAMENTE 10", async () => {
      const { limitador } = await crear();
      const clave = `conc-${Math.random()}`;
      const resultados = await Promise.all(
        Array.from({ length: 50 }, () => limitador.consumir(clave, 10, 60_000)),
      );
      expect(resultados.filter((r) => r.permitido)).toHaveLength(10);
      expect(resultados.filter((r) => !r.permitido)).toHaveLength(40);
    });
  });
}
