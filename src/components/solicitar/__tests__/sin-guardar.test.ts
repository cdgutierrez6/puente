import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * Invariante 1 del juez: en PUENTE_MODO=demo, /solicitar no crea ni guarda nada, tampoco por la
 * puerta "Escribir en vez de elegir" (que abre este formulario).
 *
 * Se prueba por COMPORTAMIENTO: se ejecuta el componente real, se escribe en el formulario, se
 * envía y se mira qué hizo con `fetch` y con el almacenamiento del navegador. No se lee el código
 * fuente: mover una línea sin cambiar el comportamiento no rompe nada, y un cambio de comportamiento
 * sí. No hay jsdom ni Testing Library en el repo (y no se añaden dependencias), así que un
 * mini-ejecutor de hooks (abajo) corre el componente en Node. El CONTROL POSITIVO (fuera de demo
 * SÍ hace POST y SÍ guarda borrador) demuestra que el ejecutor ve lo que debe ver: sin él, un
 * "no se guardó nada" podría ser un ejecutor ciego.
 */

/* ------------------------------------------------------------------------------------------
 * Mini-ejecutor de hooks. Sustituye SOLO los hooks de React; el JSX sigue siendo el real.
 * ---------------------------------------------------------------------------------------- */
const hooks = vi.hoisted(() => {
  const estado = {
    celdas: [] as unknown[],
    indice: 0,
    cambioDuranteElRender: false,
    efectos: [] as Array<{ celda: number; fn: () => void | (() => void); deps: unknown[] | undefined }>,
  };
  const igualesDeps = (a?: unknown[], b?: unknown[]) => !!a && !!b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
  return {
    estado,
    useState(inicial: unknown) {
      const i = estado.indice++;
      if (!(i in estado.celdas)) {
        const celda = { valor: typeof inicial === "function" ? (inicial as () => unknown)() : inicial, poner: (_: unknown) => {} };
        celda.poner = (nuevo: unknown) => {
          const siguiente = typeof nuevo === "function" ? (nuevo as (v: unknown) => unknown)(celda.valor) : nuevo;
          if (!Object.is(siguiente, celda.valor)) {
            celda.valor = siguiente;
            estado.cambioDuranteElRender = true;
          }
        };
        estado.celdas[i] = celda;
      }
      const celda = estado.celdas[i] as { valor: unknown; poner: (v: unknown) => void };
      return [celda.valor, celda.poner];
    },
    useRef(inicial: unknown) {
      const i = estado.indice++;
      if (!(i in estado.celdas)) estado.celdas[i] = { current: inicial };
      return estado.celdas[i];
    },
    useCallback: (fn: unknown) => fn,
    useSyncExternalStore: (_suscribir: unknown, instantanea: () => unknown) => instantanea(),
    useEffect(fn: () => void | (() => void), deps?: unknown[]) {
      const i = estado.indice++;
      const previa = estado.celdas[i] as { deps?: unknown[] } | undefined;
      if (previa && igualesDeps(previa.deps, deps)) return;
      estado.celdas[i] = { deps, limpiar: previa && (previa as { limpiar?: () => void }).limpiar };
      estado.efectos.push({ celda: i, fn, deps });
    },
  };
});

vi.mock("react", async () => ({
  ...(await vi.importActual<typeof import("react")>("react")),
  useState: hooks.useState,
  useRef: hooks.useRef,
  useCallback: hooks.useCallback,
  useEffect: hooks.useEffect,
  useSyncExternalStore: hooks.useSyncExternalStore,
}));

import { FormularioSolicitud } from "../FormularioSolicitud";
import { CLAVE_BORRADOR } from "../borrador";
import { MIN_TEXTO } from "../constantes";
import { ConfirmacionDemo } from "../../solicitar-v2/ConfirmacionDemo";

type Props = Parameters<typeof FormularioSolicitud>[0];
type Nodo = { type: unknown; props: Record<string, unknown> };

/** Monta el formulario: renderiza hasta que el estado se estabilice y corre los efectos (como React). */
function montar(props: Props) {
  hooks.estado.celdas.length = 0;
  let arbol = null as unknown as ReactElement;

  const pasada = () => {
    for (let intento = 0; intento < 20; intento++) {
      hooks.estado.indice = 0;
      hooks.estado.cambioDuranteElRender = false;
      arbol = FormularioSolicitud(props) as ReactElement;
      if (!hooks.estado.cambioDuranteElRender) break;
    }
    const pendientes = hooks.estado.efectos.splice(0);
    for (const e of pendientes) {
      const celda = hooks.estado.celdas[e.celda] as { limpiar?: () => void };
      celda.limpiar?.();
      const limpiar = e.fn();
      if (typeof limpiar === "function") celda.limpiar = limpiar;
    }
    return pendientes.length > 0 || hooks.estado.cambioDuranteElRender;
  };
  const actualizar = () => {
    for (let i = 0; i < 5 && pasada(); i++);
  };
  actualizar();

  /** Búsqueda en profundidad por las props `children` del árbol de elementos (no expande componentes hijos). */
  const recorrer = (pred: (n: Nodo) => boolean, desde: unknown): Nodo | null => {
    if (Array.isArray(desde)) {
      for (const hijo of desde) {
        const r = recorrer(pred, hijo);
        if (r) return r;
      }
      return null;
    }
    if (!desde || typeof desde !== "object" || !("props" in desde)) return null;
    const nodo = desde as Nodo;
    return pred(nodo) ? nodo : recorrer(pred, nodo.props.children);
  };
  const buscar = (pred: (n: Nodo) => boolean) => recorrer(pred, arbol);

  const conId = (id: string) => buscar((n) => n.props.id === id);
  const llamar = (nodo: Nodo | null, prop: string, ...args: unknown[]) => {
    if (!nodo) throw new Error(`No existe el elemento para «${prop}»: la pantalla cambió`);
    (nodo.props[prop] as (...a: unknown[]) => unknown)(...args);
    actualizar();
  };

  return {
    raiz: () => arbol,
    buscar,
    conId,
    /** La persona completa el formulario con datos válidos (el consentimiento aplica a "para mí"). */
    llenarValido() {
      llamar(conId("texto"), "onChange", { target: { value: "x".repeat(MIN_TEXTO + 20) } });
      // El combobox real avisa dos cosas al elegir: el texto del campo y el municipio elegido.
      const combobox = buscar((n) => typeof n.props.onElegir === "function");
      llamar(combobox, "onValor", "Pereira — Risaralda");
      llamar(buscar((n) => typeof n.props.onElegir === "function"), "onElegir", { codDane: "66001", etiqueta: "Pereira — Risaralda" });
      llamar(conId("consentimiento"), "onChange", { target: { checked: true } });
    },
    async enviar() {
      const formulario = buscar((n) => n.type === "form");
      await (formulario!.props.onSubmit as (e: unknown) => Promise<void>)({ preventDefault() {} });
      actualizar();
    },
  };
}

/* ------------------------------------------------------------------------------------------
 * Entorno: navegador falso con espías, y fetch falso
 * ---------------------------------------------------------------------------------------- */
const ESPERA_GUARDADO_MS = 400;
let almacen: { getItem: ReturnType<typeof vi.fn>; setItem: ReturnType<typeof vi.fn>; removeItem: ReturnType<typeof vi.fn> };
let fetchFalso: ReturnType<typeof vi.fn>;

const llamadasA = (ruta: string) => fetchFalso.mock.calls.filter(([url]) => url === ruta);

beforeEach(() => {
  vi.useFakeTimers();
  // Un borrador PREEXISTENTE y válido: si el formulario lo lee en demo, el texto aparecería restaurado.
  const borrador = JSON.stringify({ v: 1, guardadoEn: Date.now(), texto: "borrador viejo del navegador", municipio: null, via: "AUTO_REPORTE" });
  almacen = { getItem: vi.fn(() => borrador), setItem: vi.fn(), removeItem: vi.fn() };
  vi.stubGlobal("window", { localStorage: almacen });
  fetchFalso = vi.fn(async (url: string) =>
    url === "/api/solicitudes"
      ? new Response(JSON.stringify({ data: { casoId: "caso-1", seguimientoToken: "tok" } }), { status: 201 })
      : new Response(JSON.stringify({ data: [] }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetchFalso);
  // Solo se usa para enfocar el primer campo con error: aquí no hay página que enfocar.
  vi.stubGlobal("requestAnimationFrame", vi.fn());
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const tocaElBorrador = () =>
  [almacen.getItem, almacen.setItem, almacen.removeItem].some((espia) => espia.mock.calls.some(([clave]) => clave === CLAVE_BORRADOR));

describe("FormularioSolicitud: control positivo (fuera de demo SÍ guarda; si esto falla, el ejecutor es ciego)", () => {
  it("v1 normal: lee el borrador, lo guarda al escribir y hace POST a /api/solicitudes", async () => {
    const f = montar({ modoDemo: false });
    expect(almacen.getItem).toHaveBeenCalledWith(CLAVE_BORRADOR);

    f.llenarValido();
    vi.advanceTimersByTime(ESPERA_GUARDADO_MS + 50);
    expect(almacen.setItem).toHaveBeenCalledWith(CLAVE_BORRADOR, expect.stringContaining("Pereira"));

    await f.enviar();
    const posts = llamadasA("/api/solicitudes");
    expect(posts).toHaveLength(1);
    expect(posts[0][1]).toMatchObject({ method: "POST" });
  });
});

describe("FormularioSolicitud: en demo no crea nada en el servidor", () => {
  // Garantía 1 (envío): en demo, o con sinGuardar, jamás hay POST.
  const casos: Array<[string, Props]> = [
    ["demo con la página v1 (no pasa sinGuardar)", { modoDemo: true }],
    ["demo con la página v2 (sinGuardar activo)", { modoDemo: true, sinGuardar: true }],
    ["sinGuardar pedido aunque no sea demo (v2)", { modoDemo: false, sinGuardar: true }],
  ];
  // Garantía 2 (borrador): solo la v2 (sinGuardar) deja el borrador del navegador intacto. La v1
  // en demo lo conserva, como antes de la ronda 3: es local al dispositivo, no escribe en Puente.
  const casosSinBorrador = casos.filter(([, p]) => p.sinGuardar);

  it.each(casos)("%s: ningún POST y la pantalla pasa a la demostración", async (_n, props) => {
    const f = montar(props);
    f.llenarValido();
    await f.enviar();
    expect(llamadasA("/api/solicitudes")).toEqual([]);
    expect(f.raiz().type).toBe(ConfirmacionDemo);
  });

  it.each(casosSinBorrador)("%s: no lee, no escribe ni borra el borrador del navegador", async (_n, props) => {
    const f = montar(props);
    f.llenarValido();
    vi.advanceTimersByTime(ESPERA_GUARDADO_MS * 5);
    await f.enviar();
    vi.advanceTimersByTime(ESPERA_GUARDADO_MS * 5);
    expect(tocaElBorrador()).toBe(false);
  });

  it.each(casosSinBorrador)("%s: no restaura el borrador viejo aunque exista", (_n, props) => {
    const f = montar(props);
    expect((f.conId("texto")!.props as { value: string }).value).toBe("");
  });

  it("demo con la página v1: el borrador local SÍ se guarda (comportamiento previo, lo cubre el E2E)", () => {
    const f = montar({ modoDemo: true });
    f.llenarValido();
    vi.advanceTimersByTime(ESPERA_GUARDADO_MS * 5);
    expect(tocaElBorrador()).toBe(true);
  });

  it("en demo no pide nombre, teléfono ni ubicación (la API los rechazaría)", () => {
    const f = montar({ modoDemo: true });
    expect(f.conId("nombre")).toBeNull();
    expect(f.conId("telefono")).toBeNull();
    expect(f.conId("ubicacion")).toBeNull();
  });

  it("con datos inválidos tampoco hay POST: se quedan los errores en pantalla", async () => {
    const f = montar({ modoDemo: true });
    await f.enviar();
    expect(llamadasA("/api/solicitudes")).toEqual([]);
    expect(f.raiz().type).not.toBe(ConfirmacionDemo);
  });
});
