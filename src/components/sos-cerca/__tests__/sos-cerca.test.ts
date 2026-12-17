import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FlujoCerca } from "../FlujoCerca";
import type { Paso } from "../flujo";
import { conNumero, TEXTO_NO_ENTRAR, TODOS_LOS_TEXTOS_CERCA } from "../textos";
import { encontrarJerga } from "@/content/glosario";
import { FRASES_PROHIBIDAS, TIEMPO_EN_ATRAPAMIENTO } from "@/content/guias/tipos";
import { resolverConsejos } from "@/content/guias/resolver";
import { aConsejo, aFuente, firmar, HOY } from "@/content/guias/__tests__/fixtures";
import type { DatosGuia } from "@/content/guias/resolver";

const texto = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

function html(paso: Paso, consejos = [] as Parameters<typeof FlujoCerca>[0]["consejos"]): string {
  return renderToStaticMarkup(createElement(FlujoCerca, { numero: "123", consejos, pasoInicial: paso }));
}

/** Registro de PRUEBA con un consejo firmado y otro bloqueado. Nada de esto es contenido real. */
function datosDePrueba(): DatosGuia {
  const firmado = aConsejo({ id: "sismo.ayudar.prueba-firmado", fase: "ayudar-a-atrapado", texto: { es: "Texto de prueba firmado." } });
  const bloqueado = aConsejo({
    id: "sismo.ayudar.prueba-bloqueado",
    fase: "ayudar-a-atrapado",
    texto: { es: "Texto de prueba bloqueado." },
    bloqueos: ["MEDICO"],
  });
  const borrador = aConsejo({ id: "sismo.ayudar.prueba-borrador", fase: "ayudar-a-atrapado", texto: { es: "Texto de prueba borrador." }, estado: "borrador" });
  const todos = [firmado, bloqueado, borrador];
  return {
    consejos: todos,
    revisiones: todos.flatMap((c) => firmar(c, ["contenido", "idioma-es", "legal"])),
    fuentes: [aFuente()],
  };
}

describe("FlujoCerca: B0 con «sí hay peligro»", () => {
  const consejos = (() => {
    const r = resolverConsejos("SISMO", "ayudar-a-atrapado", { pais: "CO", idioma: "es", hoy: HOY }, datosDePrueba());
    return r.estado === "publicada" ? r.consejos : [];
  })();

  it("la prueba parte de consejos reales que SÍ pasan la puerta (si no, el resto no probaría nada)", () => {
    expect(consejos.map((c) => c.texto)).toContain("Texto de prueba firmado.");
  });

  it("'alejate' dice «Aléjate» y no muestra ningún paso de ayuda, dato, consejo ni botón de compartir", () => {
    const h = html("alejate", consejos);
    const t = texto(h);
    expect(t).toContain("Aléjate. Llama desde un sitio seguro.");
    for (const prohibido of ["Siguiente", "Datos que te pueden pedir", "Texto de prueba", "Mientras llega", "Abrir en", "sms:", "wa.me"]) {
      expect(h).not.toContain(prohibido);
    }
  });

  it("antes de contestar B0 tampoco hay pasos de ayuda", () => {
    const h = html("b0", consejos);
    for (const prohibido of ["Siguiente", "Datos que te pueden pedir", "Texto de prueba", "sms:"]) expect(h).not.toContain(prohibido);
    expect(texto(h)).toContain(TEXTO_NO_ENTRAR);
  });
});

describe("FlujoCerca: lo bloqueado o sin firma no se renderiza", () => {
  it("B2 muestra el consejo firmado, con su fuente y rótulo de revisión, y nunca el bloqueado ni el borrador", () => {
    const r = resolverConsejos("SISMO", "ayudar-a-atrapado", { pais: "CO", idioma: "es", hoy: HOY }, datosDePrueba());
    const consejos = r.estado === "publicada" ? r.consejos : [];
    const t = texto(html("b2", consejos));
    expect(t).toContain("Texto de prueba firmado.");
    expect(t).toContain("Fuente:");
    expect(t).not.toContain("bloqueado");
    expect(t).not.toContain("borrador");
  });

  it("B2 sin ningún consejo firmado dice «llama y pregunta» con el número local", () => {
    const t = texto(html("b2"));
    expect(t).toContain("Llama al 123 y pregunta");
    expect(t).not.toContain("{NUMERO}");
  });
});

describe("FlujoCerca: modo familiar o testigo remoto", () => {
  const t = texto(html("remoto"));

  it("dice NO ir por cuenta a la zona y manda a preguntar al número local", () => {
    expect(t).toContain("No vayas por tu cuenta a la zona");
    expect(t).toContain("llama al 123 y pregunta si te conviene ir");
  });

  it("explica qué datos reunir y qué decir, y aclara que quien llama no está en el lugar", () => {
    expect(t).toContain("Reúne estos datos");
    expect(t).toContain("Qué decir cuando contesten");
    expect(t).toContain("Yo no estoy en el lugar");
  });

  it("no pide ubicación (la de quien está lejos no sirve) ni ofrece pasos del modo presente", () => {
    expect(t).not.toContain("Buscar mi ubicación");
    expect(t).not.toContain("Primero, tu seguridad");
    expect(t).not.toContain("Siguiente");
  });

  it("no deja llaves sin resolver", () => {
    expect(t).not.toMatch(/\{[A-Z_]+\}/);
  });
});

describe("copy fijo de /sos/cerca: Do No Harm", () => {
  const textos = TODOS_LOS_TEXTOS_CERCA.map((x) => conNumero(x, "123"));

  it("pasa la lista negra de consejos (promesas, tiempos, INSARAG, torniquete, etc.)", () => {
    const fallos = textos.flatMap((x) =>
      FRASES_PROHIBIDAS.filter((f) => f.patron.test(x)).map((f) => `${f.razon}: «${x.slice(0, 50)}»`),
    );
    expect(fallos).toEqual([]);
    expect(textos.filter((x) => TIEMPO_EN_ATRAPAMIENTO.test(x))).toEqual([]);
  });

  it("no contiene jerga ni promesas del glosario", () => {
    expect(textos.flatMap((x) => encontrarJerga(x))).toEqual([]);
  });

  it("no instruye a extraer ni mover escombros ni usa símbolos de rescatistas", () => {
    const peligrosos = /\b(saca\w*|sacar\w*|extra[eí]\w*|remuev\w*|remover|levant\w*|mu[eé]vel\w*|mover(la|lo|le)?|escombros)\b/i;
    expect(textos.filter((x) => peligrosos.test(x))).toEqual([]);
  });

  it("sin patrocinio, donaciones, «pánico» ni estado «enviado»", () => {
    const todo = [...textos, texto(html("b1")), texto(html("remoto"))].join(" ");
    expect(todo).not.toMatch(/patrocin|donaci|donar|sponsor|p[áa]nico|\benviado\b/i);
  });

  it("no usa cifras escritas a mano (los números salen del registro)", () => {
    expect(TODOS_LOS_TEXTOS_CERCA.filter((x) => /\d/.test(x))).toEqual([]);
  });
});

describe("producción de /sos/cerca: sin servidor ni almacenamiento", () => {
  const RAIZ = process.cwd();
  function archivos(ruta: string): string[] {
    const abs = join(RAIZ, ruta);
    if (!statSync(abs).isDirectory()) return [ruta];
    return readdirSync(abs).flatMap((h) => (h === "__tests__" ? [] : archivos(join(ruta, h))));
  }
  const produccion = [...archivos("src/components/sos-cerca"), ...archivos("src/app/(public)/sos/cerca")].filter((f) => /\.tsx?$/.test(f));

  it("hay archivos que revisar", () => expect(produccion.length).toBeGreaterThan(5));

  it.each(produccion)("%s no hace fetch ni toca base de datos, cookies o almacenamiento", (f) => {
    const src = readFileSync(join(RAIZ, f), "utf8");
    expect(src).not.toMatch(/\bfetch\s*\(|localStorage|sessionStorage|document\.cookie|@\/lib\/db|@prisma|server-only|"use server"/);
  });

  it.each(produccion)("%s no usa el rojo de emergencia por su cuenta", (f) => {
    expect(readFileSync(join(RAIZ, f), "utf8")).not.toMatch(/color-emergencia|b42318|text-red|bg-red|border-red/);
  });
});
