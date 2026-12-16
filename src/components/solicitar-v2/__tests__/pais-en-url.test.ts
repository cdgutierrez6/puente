import { describe, expect, it } from "vitest";
import { PAIS_NO_ENCONTRADO_PARAM } from "@/components/shell-v2/numero-del-shell";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { HREF_FORMULARIO_ESCRITO } from "../formulario";
import { fijarPaisActivo, leerPaisActivo } from "@/components/shell-v2/pais-activo";
import { paisEfectivoDelShell } from "@/components/shell-v2/numero-del-shell";
import {
  hrefConPais,
  paisInicialDesdeParametro,
  paisParamDeRespuesta,
  publicarPaisDelAsistente,
  retirarPaisDelAsistente,
  sincronizarPaisEnUrl,
  urlConPais,
} from "../pais-en-url";
import { OPCIONES_PAIS, RESPUESTAS_INICIALES } from "../respuestas";

describe("paisParamDeRespuesta", () => {
  it("Colombia (el caso por defecto) quita el parámetro: no ensucia la URL", () => {
    expect(paisParamDeRespuesta(RESPUESTAS_INICIALES.pais)).toBeNull();
  });
  it("otro país lleva su código en mayúsculas", () => {
    expect(paisParamDeRespuesta({ tipo: "opcion", codigo: "MX", nombre: "México" })).toBe("MX");
  });
  it("'No encuentro mi lugar' y país vacío usan el código no registrado (nunca el 123)", () => {
    expect(paisParamDeRespuesta({ tipo: "no-encuentro", referencia: "" })).toBe(PAIS_NO_ENCONTRADO_PARAM);
    expect(paisParamDeRespuesta(null)).toBe(PAIS_NO_ENCONTRADO_PARAM);
  });
  it("el código no registrado resuelve a 'sin-certeza' (112 de respaldo)", () => {
    expect(resolverNumerosEmergencia(PAIS_NO_ENCONTRADO_PARAM).estado).toBe("sin-certeza");
  });
});

describe("urlConPais", () => {
  const base = "http://localhost/solicitar";
  it("pone el parámetro", () => {
    expect(urlConPais(base, "MX")).toBe("http://localhost/solicitar?pais=MX");
  });
  it("lo quita sin dejar '?' suelto", () => {
    expect(urlConPais(`${base}?pais=MX`, null)).toBe(base);
  });
  it("conserva el resto de la query y el hash", () => {
    expect(urlConPais(`${base}?modo=x#a`, "MX")).toBe("http://localhost/solicitar?modo=x&pais=MX#a");
    expect(urlConPais(`${base}?pais=MX&modo=x#a`, null)).toBe("http://localhost/solicitar?modo=x#a");
  });
  it("reemplaza un país previo", () => {
    expect(urlConPais(`${base}?pais=MX`, "PE")).toBe("http://localhost/solicitar?pais=PE");
  });
});

describe("paisInicialDesdeParametro", () => {
  it("ausente o CO => Colombia", () => {
    for (const p of [undefined, null, "", "CO", "co"]) expect(paisInicialDesdeParametro(p)).toEqual(RESPUESTAS_INICIALES.pais);
  });
  it("XX y desconocidos => 'no encuentro'", () => {
    for (const p of ["XX", "ZZ", "basura"]) expect(paisInicialDesdeParametro(p)).toEqual({ tipo: "no-encuentro", referencia: "" });
  });
  it("round-trip para cada país de la lista y para 'no encuentro'", () => {
    for (const o of OPCIONES_PAIS) {
      const x = { tipo: "opcion", codigo: o.codigo, nombre: o.nombre } as const;
      expect(paisInicialDesdeParametro(paisParamDeRespuesta(x)), o.codigo).toEqual(x);
    }
    const ne = { tipo: "no-encuentro", referencia: "" } as const;
    expect(paisInicialDesdeParametro(paisParamDeRespuesta(ne))).toEqual(ne);
  });
});

describe("sincronizarPaisEnUrl (el efecto del asistente, con window falso)", () => {
  function ventana(href: string) {
    const llamadas: Array<{ estado: unknown; url: string }> = [];
    const v = {
      location: { href },
      history: {
        state: { __NA: true },
        replaceState(estado: unknown, _t: string, url: string) {
          llamadas.push({ estado, url });
          v.location.href = url;
        },
      },
    };
    return { v, llamadas };
  }
  const MX = { tipo: "opcion", codigo: "MX", nombre: "México" } as const;

  it("elegir México escribe ?pais=MX y conserva history.state del router", () => {
    const { v, llamadas } = ventana("http://localhost/solicitar");
    expect(sincronizarPaisEnUrl(MX, v)).toBe(true);
    expect(llamadas).toEqual([{ estado: { __NA: true }, url: "http://localhost/solicitar?pais=MX" }]);
  });
  it("volver a Colombia quita el parámetro", () => {
    const { v } = ventana("http://localhost/solicitar?pais=MX");
    sincronizarPaisEnUrl(RESPUESTAS_INICIALES.pais, v);
    expect(v.location.href).toBe("http://localhost/solicitar");
  });
  it("'No encuentro mi lugar' escribe XX", () => {
    const { v } = ventana("http://localhost/solicitar");
    sincronizarPaisEnUrl({ tipo: "no-encuentro", referencia: "" }, v);
    expect(v.location.href).toBe("http://localhost/solicitar?pais=XX");
  });
  it("si la URL ya está bien no llama a replaceState", () => {
    const { v, llamadas } = ventana("http://localhost/solicitar?pais=MX");
    expect(sincronizarPaisEnUrl(MX, v)).toBe(false);
    expect(llamadas).toHaveLength(0);
  });
  it("si la URL pierde el parámetro con México elegido, se reescribe", () => {
    const { v } = ventana("http://localhost/solicitar");
    sincronizarPaisEnUrl(MX, v);
    expect(v.location.href).toContain("pais=MX");
  });
});

describe("publicarPaisDelAsistente / retirarPaisDelAsistente (lo que el shell pinta en caliente)", () => {
  const ventanaFalsa = (href: string) => {
    const v = {
      location: { href },
      history: { state: null, replaceState: (_e: unknown, _t: string, url: string) => void (v.location.href = url) },
    };
    return v;
  };
  const fijados: Array<string | null | undefined> = [];
  const fijar = (valor: string | null | undefined) => void fijados.push(valor);
  const publicar = (pais: Parameters<typeof publicarPaisDelAsistente>[0]) => {
    fijados.length = 0;
    const v = ventanaFalsa("http://localhost/solicitar");
    publicarPaisDelAsistente(pais, v, fijar);
    return v;
  };

  it("México fija 'MX' en el store y también escribe la URL (recarga/compartir)", () => {
    const v = publicar({ tipo: "opcion", codigo: "MX", nombre: "México" });
    expect(fijados).toEqual(["MX"]);
    expect(v.location.href).toContain("pais=MX");
  });
  it("Colombia fija null (Colombia fijada), NO undefined (nadie fijó)", () => {
    publicar(RESPUESTAS_INICIALES.pais);
    expect(fijados).toEqual([null]);
  });
  it("'No encuentro mi lugar' fija 'XX' (112, nunca 123)", () => {
    publicar({ tipo: "no-encuentro", referencia: "" });
    expect(fijados).toEqual([PAIS_NO_ENCONTRADO_PARAM]);
  });
  it("al desmontar suelta el país: undefined", () => {
    fijados.length = 0;
    retirarPaisDelAsistente(fijar);
    expect(fijados).toEqual([undefined]);
  });
});

describe("hrefConPais (enlace 'Escribir en vez de elegir' conserva el país)", () => {
  it("México viaja al formulario escrito: el shell sigue en 112 allí", () => {
    const href = hrefConPais(HREF_FORMULARIO_ESCRITO, { tipo: "opcion", codigo: "MX", nombre: "México" });
    expect(href).toBe("/solicitar?modo=escribir&pais=MX");
    expect(href.startsWith("/")).toBe(true);
  });
  it("'No encuentro mi lugar' viaja como XX (112, nunca 123)", () => {
    expect(hrefConPais(HREF_FORMULARIO_ESCRITO, { tipo: "no-encuentro", referencia: "" })).toBe("/solicitar?modo=escribir&pais=XX");
  });
  it("Colombia deja el enlace tal cual, sin parámetro", () => {
    expect(hrefConPais(HREF_FORMULARIO_ESCRITO, RESPUESTAS_INICIALES.pais)).toBe(HREF_FORMULARIO_ESCRITO);
  });
});

describe("ciclo montar-desmontar con el store real", () => {
  it("tras desmontar con Colombia fijada, entrar por enlace a /solicitar?pais=MX no hereda la Colombia vieja", () => {
    fijarPaisActivo(null); // el asistente estaba en Colombia
    retirarPaisDelAsistente(fijarPaisActivo); // cleanup al salir de /solicitar
    expect(leerPaisActivo()).toBeUndefined();
    // Primer pintado del asistente nuevo: manda la URL, no un null viejo (que daría tel:123).
    expect(paisEfectivoDelShell("/solicitar", "MX", leerPaisActivo())).toBe("MX");
  });
  it("contraprueba: SIN la limpieza, el null viejo taparía el MX de la URL (el riesgo que el cleanup evita)", () => {
    fijarPaisActivo(null);
    expect(paisEfectivoDelShell("/solicitar", "MX", leerPaisActivo())).toBeNull();
    fijarPaisActivo(undefined);
  });
});
