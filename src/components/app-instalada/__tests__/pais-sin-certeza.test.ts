/**
 * Invariante: el nombre de un país sin número confirmado NUNCA acompaña a un número (el 112 de respaldo
 * no es "el número de Argentina"). Se recorren todos, en la pantalla sin conexión y en el modo voz.
 */
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { OPCIONES_PAIS } from "@/content/emergencia/paises";
import { scriptSinConexion } from "../pantalla-sin-conexion";
import { accionDeComando, botonesDeLlamada } from "../voz/comandos";

const SIN_CERTEZA = OPCIONES_PAIS.filter((p) => resolverNumerosEmergencia(p.codigo).estado === "sin-certeza");

type Falso = Record<string, unknown> & { textContent: string; value: string; href: string; hijos: Falso[] };

/** Ejecuta el script real de la pantalla con un DOM mínimo y devuelve lo que la persona leería. */
function pantalla(direccion: string) {
  const crear = (): Falso => {
    const e = {
      value: "",
      href: "",
      hidden: false,
      hijos: [] as Falso[],
      texto: "",
      oyentes: {} as Record<string, () => void>,
      get textContent() {
        return this.texto;
      },
      set textContent(v: string) {
        this.texto = v;
        this.hijos = [];
      },
      appendChild(h: Falso) {
        this.hijos.push(h);
      },
      addEventListener(tipo: string, m: () => void) {
        this.oyentes[tipo] = m;
      },
    };
    return e as unknown as Falso;
  };
  const elementos: Record<string, Falso> = {};
  const el = (id: string) => (elementos[id] ??= crear());
  const url = new URL(direccion);
  const location = { href: url.href, search: url.search };
  vm.runInNewContext(scriptSinConexion(), {
    document: { getElementById: el, createElement: crear },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    location,
    history: {
      replaceState: (_: unknown, __: string, href: string) => {
        location.href = href;
        location.search = new URL(href).search;
      },
    },
    navigator: {},
    URL,
    URLSearchParams,
  });
  return {
    location,
    el,
    botones: () => el("numeros").hijos.filter((h) => h.href).map((h) => h.textContent),
    leido: () => [el("donde").textContent, ...el("numeros").hijos.map((h) => h.textContent), el("aviso").textContent, el("mensaje").value].join("\n"),
    elegir(codigo: string) {
      el("pais").value = codigo;
      (el("pais") as unknown as { oyentes: { change: () => void } }).oyentes.change();
    },
  };
}

describe("país sin número confirmado", () => {
  it("hay países así (si no, estas pruebas no comprueban nada)", () => expect(SIN_CERTEZA.length).toBeGreaterThan(0));

  it.each(SIN_CERTEZA.map((p) => [p.codigo, p.nombre]))("%s: la pantalla sin conexión no nombra %s junto a un número", (codigo, nombre) => {
    const p = pantalla(`https://puente.test/sos?pais=${codigo}`);
    expect(p.botones()).toEqual(["Llamar al 112", "Llamar al 911"]);
    expect(p.leido()).not.toContain(nombre);
    expect(p.el("mensaje").value).toContain("a la línea de emergencias");
  });

  it.each(SIN_CERTEZA.map((p) => [p.codigo, p.nombre]))("%s: el modo voz no nombra %s", (codigo, nombre) => {
    const textos = [accionDeComando("llamar", codigo).decir, ...botonesDeLlamada(codigo).map((b) => b.texto)].join("\n");
    expect(textos).not.toContain(nombre);
    expect(textos).not.toContain("para el lugar que indicaste");
  });
});

describe("pantalla sin conexión: país", () => {
  it("sin país, el de Colombia va primero y diciendo que es de Colombia", () => {
    const p = pantalla("https://puente.test/sos/atrapado");
    expect(p.botones()).toEqual(["Si estás en Colombia: llamar al 123", "Llamar al 112", "Llamar al 911"]);
    expect(p.el("mensaje").value).toContain("a la línea de emergencias");
  });

  it('"No encuentro mi lugar" (o un ?pais= ilegible) no ofrece el de Colombia', () => {
    for (const codigo of ["XX", "<x>"]) expect(pantalla(`https://puente.test/?pais=${codigo}`).botones()).toEqual(["Llamar al 112", "Llamar al 911"]);
  });

  it("elegir otro país corrige ?pais=: reintentar no vuelve al anterior", () => {
    const p = pantalla("https://puente.test/sos?pais=CO&origen=app");
    p.elegir("MX");
    expect(p.location.href).toBe("https://puente.test/sos?pais=MX&origen=app");
    p.elegir("");
    expect(p.location.href).toBe("https://puente.test/sos?origen=app");
  });
});
