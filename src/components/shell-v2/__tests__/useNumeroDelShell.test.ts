import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Cableado del hook del shell. PORQUÉ existe: el defecto real (la barra roja, el aviso DEMO y "Llamar"
 * seguían en tel:123 con México elegido) vivía en el cableado, no en las funciones puras, y los tests de
 * las puras estaban en verde. Aquí NO hay DOM (el proyecto unit corre en node): `useSyncExternalStore` se
 * sustituye por una lectura directa del snapshot de CLIENTE, que es lo que ve el shell tras hidratar.
 * Si alguien vuelve a leer solo `useSearchParams`, el primer caso se pone rojo.
 */
const router = vi.hoisted(() => ({ pathname: "/solicitar", pais: null as string | null }));

vi.mock("next/navigation", () => ({
  usePathname: () => router.pathname,
  useSearchParams: () => new URLSearchParams(router.pais === null ? "" : `pais=${router.pais}`),
}));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useSyncExternalStore: (_suscribir: unknown, snapshot: () => unknown) => snapshot(),
}));

import { fijarPaisActivo } from "../pais-activo";
import { useNumeroDelShell } from "../useNumeroDelShell";

beforeEach(() => {
  router.pathname = "/solicitar";
  router.pais = null;
});
afterEach(() => fijarPaisActivo(undefined));

describe("useNumeroDelShell lee el store del asistente, no solo la URL", () => {
  it("Un país sin número registrado, fijado por el asistente con la URL todavía sin ?pais= => 112, nunca 123", () => {
    fijarPaisActivo("VE");
    expect(useNumeroDelShell()).toBe("112");
  });
  it("'No encuentro mi lugar' (XX) fijado => 112", () => {
    fijarPaisActivo("XX");
    expect(useNumeroDelShell()).toBe("112");
  });
  it("Colombia fijada (null) gana sobre un ?pais=MX viejo de la URL", () => {
    router.pais = "MX";
    fijarPaisActivo(null);
    expect(useNumeroDelShell()).toBe("123");
  });
  it("sin país fijado manda la URL (recarga, enlace compartido)", () => {
    router.pais = "VE";
    expect(useNumeroDelShell()).toBe("112");
  });
  it("un ?pais= presente pero inválido cae a 112, nunca a 123", () => {
    router.pais = "MEX";
    expect(useNumeroDelShell()).toBe("112");
  });
  it("fuera de /solicitar el store no cambia el número (un país viejo no contamina otras rutas)", () => {
    router.pathname = "/mapa";
    fijarPaisActivo("MX");
    expect(useNumeroDelShell()).toBe("123");
  });
});
