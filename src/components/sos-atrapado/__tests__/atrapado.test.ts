import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { ESCENARIOS, OPCIONES_VEHICULO } from "@/content/atrapado/chips";
import { resolverNumerosEmergencia } from "@/content/emergencia";
import { ALFABETO_PLUS_CODE, codificarPlusCode } from "@/lib/pluscode";
import { longitudGsm7, esGsm7 } from "@/content/atrapado/plantillas-sms";
import { codificarFragmento, leerFragmento } from "../datos-compartidos";
import { SIMBOLOS_SIN_NOMBRE, deletrearPlusCode } from "../deletrear";
import { construirVista, prepararGuiaAtrapado, tarjetaAplica } from "../guia-atrapado";
import { componerMensajeAtrapado } from "../mensaje-atrapado";
import { rutaConPais } from "../rutas";
import * as textos from "../textos";

const RAIZ = process.cwd();
const CTX = { pais: "CO", idioma: "es", hoy: "2026-12-16" } as const;
const numeros = resolverNumerosEmergencia("CO");

describe("TODOS_LOS_TEXTOS_ATRAPADO", () => {
  const todos = textos.TODOS_LOS_TEXTOS_ATRAPADO;

  it("no tiene jerga ni promesas de rescate o de tiempos", () => {
    expect(todos.flatMap((t) => encontrarJerga(t).map((p) => `${p} en «${t.slice(0, 50)}»`))).toEqual([]);
  });

  it("nunca dice que algo fue enviado o recibido (Puente no puede saberlo)", () => {
    for (const t of todos) expect(t, t).not.toMatch(/enviado|recibimos|recibido|a salvo|panico|pánico|llegar[áa]/i);
  });

  it("no lleva patrocinio ni donaciones", () => {
    for (const t of todos) expect(t, t).not.toMatch(/sponsor|donar|donaci|patrocin|apoyar/i);
  });

  it("incluye cada texto fijo exportado (no se olvida ninguno)", () => {
    const olvidados = Object.entries(textos)
      .filter(([nombre, v]) => nombre !== "TODOS_LOS_TEXTOS_ATRAPADO" && typeof v === "string" && !v.startsWith("/"))
      .filter(([, v]) => !todos.includes(v as string))
      .map(([n]) => n);
    expect(olvidados).toEqual([]);
  });

  it("dice que Puente no atiende desde aquí y que no se guarda para usar sin señal", () => {
    const junto = todos.join(" ");
    expect(junto).toContain("no puede asegurar que alguien te responda");
    expect(junto).toContain("todavía no recibe avisos");
    expect(junto).toContain("todavía no se guarda en tu teléfono para abrirla sin señal");
    expect(junto).toContain("no registró ninguna solicitud");
  });
});

describe("fragmento de la dirección (A2 -> A4)", () => {
  it("ida y vuelta conserva los datos válidos", () => {
    const d = { plusCode: "8FVC9G8F+6X", radioM: 30, leidoEn: Date.UTC(2026, 11, 16), referencia: "Junto a la panadería", personas: "2", heridos: "si", peligros: ["gas", "humo"], telefono: "3001234567" };
    expect(leerFragmento(codificarFragmento(d))).toEqual(d);
  });

  it("descarta lo inválido: código falso, ids desconocidos, números absurdos", () => {
    const f = "#c=HOLA&r=-5&t=12&n=99&h=quiza&g=gas,fuego-azul&w=abc3001";
    expect(leerFragmento(f)).toEqual({ peligros: ["gas"], telefono: "3001" });
  });

  it("recorta una referencia larguísima y no deja pasar etiquetas (React escapa, pero se limita)", () => {
    const d = leerFragmento(`#d=${"a".repeat(500)}`);
    expect(d.referencia).toHaveLength(120);
  });

  it("sin datos no hay fragmento", () => {
    expect(codificarFragmento({})).toBe("");
  });

  it("el código se escribe con %2B y se lee de vuelta con el +", () => {
    expect(codificarFragmento({ plusCode: "8FVC9G8F+6X" })).toContain("%2B");
  });
});

describe("deletreo del código de ubicación", () => {
  it("todo símbolo del alfabeto tiene nombre", () => {
    expect(SIMBOLOS_SIN_NOMBRE).toEqual([]);
    expect(ALFABETO_PLUS_CODE.length).toBe(20);
  });
  it("dice cada símbolo en orden", () => {
    expect(deletrearPlusCode("8FVC9G8F+6X")).toBe("ocho, efe, uve, ce, nueve, ge, ocho, efe, más, seis, equis");
  });
});

describe("mensaje de texto de A2", () => {
  it("cabe en un solo SMS y es GSM-7 en el peor caso", () => {
    const plusCode = codificarPlusCode(4.711, -74.0721);
    const m = componerMensajeAtrapado({ plusCode, radioM: 9999, referencia: "ñandú ".repeat(30), personas: "5+", heridos: "no-se", telefono: "+57 300 123 4567", hora: "23:59" });
    expect(longitudGsm7(m)).toBeLessThanOrEqual(160);
    expect(esGsm7(m)).toBe(true);
    expect(m).toContain(plusCode);
  });
  it("no promete nada ni dice 'enviado'", () => {
    expect(componerMensajeAtrapado({ referencia: "Cali" })).not.toMatch(/enviado|ayuda|llegar|rescat/i);
  });
});

describe("rutas conservan el país del evento", () => {
  it("Colombia no añade parámetro; otro país sí", () => {
    expect(rutaConPais("/sos/atrapado", "CO")).toBe("/sos/atrapado");
    expect(rutaConPais("/sos/atrapado", "mx")).toBe("/sos/atrapado?pais=MX");
    expect(rutaConPais("/sos/atrapado/dictar", "CO", "#c=1")).toBe("/sos/atrapado/dictar#c=1");
  });
});

describe("guía por escenario (A1)", () => {
  it("la tarjeta NO se muestra en agua, lodo/nieve, vehículo en el agua ni sin responder dónde está el vehículo", () => {
    expect(tarjetaAplica("agua", null)).toBe(false);
    expect(tarjetaAplica("lodo-nieve", null)).toBe(false);
    expect(tarjetaAplica("vehiculo", null)).toBe(false);
    expect(tarjetaAplica("vehiculo", "en-el-agua")).toBe(false);
    expect(tarjetaAplica("vehiculo", "bajo-escombros")).toBe(true);
    expect(tarjetaAplica(null, null)).toBe(true);
    expect(tarjetaAplica("escombros", null)).toBe(true);
  });

  const guia = prepararGuiaAtrapado(CTX, numeros);

  it("en Colombia la tarjeta trae sus 5 líneas provisionales, con el rótulo de 'sin firma'", () => {
    expect(guia.lineasTarjeta).toHaveLength(5);
    expect(guia.rotuloTarjeta).toMatch(/sin firma|aún sin firma/i);
  });

  it("fuera de Colombia no se muestra ninguna línea de la guía colombiana", () => {
    const mx = prepararGuiaAtrapado({ ...CTX, pais: "MX" }, resolverNumerosEmergencia("MX"));
    expect(mx.lineasTarjeta).toEqual([]);
    expect(mx.sinTarjeta).toMatch(/no tenemos una guía revisada/);
    expect(mx.sinTarjeta).not.toContain("{");
  });

  it("hay una vista para cada escenario y subescenario, sin llaves sueltas", () => {
    const claves = ["inicio", ...ESCENARIOS.map((e) => e.id), ...OPCIONES_VEHICULO.map((o) => `vehiculo/${o.id}`)];
    expect(Object.keys(guia.vistas).sort()).toEqual([...claves].sort());
    for (const v of Object.values(guia.vistas)) expect(JSON.stringify(v)).not.toContain("{NUMERO");
  });

  it("vehículo pregunta primero; en el agua y lodo/nieve solo se dice que llame", () => {
    expect(guia.vistas.vehiculo.pregunta?.opciones).toHaveLength(2);
    expect(guia.vistas["vehiculo/en-el-agua"].soloLlamar).toContain("123");
    expect(guia.vistas["lodo-nieve"].soloLlamar).toContain("123");
    expect(guia.vistas["lodo-nieve"].consejos).toEqual([]);
  });

  it("hoy ningún consejo extra (todos son borrador) llega a la pantalla", () => {
    for (const v of Object.values(guia.vistas)) expect(v.consejos).toEqual([]);
  });

  it("con tarjeta a la vista y sin extras no se añade ruido", () => {
    expect(construirVista("escombros", null, CTX, "123").soloLlamar).toBeNull();
  });
});

describe("código de producción: sin red, sin guardar, sin servidor", () => {
  const archivos: string[] = [];
  const visitar = (ruta: string) => {
    for (const h of readdirSync(join(RAIZ, ruta))) {
      if (h === "__tests__") continue;
      const hija = join(ruta, h);
      if (statSync(join(RAIZ, hija)).isDirectory()) visitar(hija);
      else if (/\.(ts|tsx)$/.test(h)) archivos.push(hija);
    }
  };
  visitar("src/components/sos-atrapado");
  visitar("src/app/(public)/sos/atrapado");

  it("encontró los archivos", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(15);
  });

  it("no hace peticiones, no guarda en el navegador, no toca base de datos ni acciones de servidor", () => {
    for (const f of archivos) {
      const src = readFileSync(join(RAIZ, f), "utf8");
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie/);
      expect(src, f).not.toMatch(/@\/lib\/db|@prisma|@\/core\/|"use server"|next\/headers|next\/link/);
    }
  });

  it("no carga nada de terceros (todo enlace absoluto está prohibido, salvo el esquema sms/tel)", () => {
    for (const f of archivos) {
      const src = readFileSync(join(RAIZ, f), "utf8");
      expect(src, f).not.toMatch(/https?:\/\/(?!(www\.)?w3\.org)/);
    }
  });

  it("ningún emoji", () => {
    for (const f of archivos) expect(readFileSync(join(RAIZ, f), "utf8"), f).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});
