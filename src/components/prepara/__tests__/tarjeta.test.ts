import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IDS_TARJETA_MINIMA, CONSEJOS_ATRAPADO } from "@/content/guias/consejos/CO/atrapado";
import { ENCABEZADO_TARJETA, MAX_LINEAS_TARJETA, MAX_PALABRAS_POR_LINEA, PIE_TARJETA, cuentaPalabras } from "@/content/atrapado/tarjeta-5-lineas";
import { encontrarJerga } from "@/content/glosario";
import { construirTarjeta, DATOS_TARJETA } from "../datos-tarjeta";
import { envolverTexto, escaparXml, tarjetaComoSvg } from "../tarjeta-svg";

const tarjeta = construirTarjeta();

describe("la tarjeta sale de la única fuente (tarjeta-5-lineas.ts)", () => {
  it("sus líneas son el `textoCorto` de los 5 consejos de la tarjeta mínima, en orden", () => {
    const esperadas = IDS_TARJETA_MINIMA.map((id) => CONSEJOS_ATRAPADO.find((c) => c.id === id)!.textoCorto!.es);
    expect(tarjeta.lineas).toEqual(esperadas);
    expect(tarjeta.lineas).toHaveLength(MAX_LINEAS_TARJETA);
  });

  it("el encabezado y el pie son los de la fuente, con el número local resuelto (123)", () => {
    expect(tarjeta.encabezado).toBe(ENCABEZADO_TARJETA.replace("{NUMERO_EMERGENCIA}", "123"));
    expect(tarjeta.encabezado).not.toMatch(/[{}]/);
    expect(tarjeta.pie).toBe(PIE_TARJETA);
  });

  it("cada línea es corta y sin jerga ni promesas", () => {
    for (const l of tarjeta.lineas) {
      expect(cuentaPalabras(l)).toBeLessThanOrEqual(MAX_PALABRAS_POR_LINEA);
      expect(encontrarJerga(l)).toEqual([]);
    }
    expect(encontrarJerga(`${tarjeta.encabezado} ${tarjeta.pie} ${tarjeta.rotulo}`)).toEqual([]);
  });

  it("lleva el rótulo de 'sin firma de experto' y cita a la UNGRD", () => {
    expect(tarjeta.rotulo).toMatch(/sin firma de un experto/);
    expect(tarjeta.fuentes.length).toBeGreaterThan(0);
    expect(tarjeta.fuentes.every((f) => f.entidad === "UNGRD" && f.url.startsWith("https://"))).toBe(true);
  });

  it("si el resolver deja fuera una línea (sin fuente), la tarjeta sale con menos líneas, no con texto sin respaldo", () => {
    const sinFuente = CONSEJOS_ATRAPADO.map((c) => (c.id === IDS_TARJETA_MINIMA[0] ? { ...c, fuentes: [] } : c));
    const t = construirTarjeta({ ...DATOS_TARJETA, consejos: sinFuente });
    expect(t.lineas).toHaveLength(4);
    expect(t.lineas).not.toContain(tarjeta.lineas[0]);
  });

  it("si no pasa ninguna línea, la tarjeta queda vacía (la página no ofrece imagen)", () => {
    expect(construirTarjeta({ ...DATOS_TARJETA, consejos: [] }).lineas).toEqual([]);
  });
});

describe("public/tarjeta-atrapado.svg es una salida generada, no un archivo escrito aparte", () => {
  const svg = tarjetaComoSvg(tarjeta);

  // Si cambia el contenido: `npx vitest run src/components/prepara -u` reescribe el archivo.
  it("coincide byte a byte con lo que genera tarjetaComoSvg", async () => {
    await expect(svg).toMatchFileSnapshot("../../../../public/tarjeta-atrapado.svg");
  });

  it("el archivo publicado contiene las 5 líneas, el encabezado y el rótulo (escapados)", () => {
    const publicado = readFileSync(new URL("../../../../public/tarjeta-atrapado.svg", import.meta.url), "utf8");
    for (const t of [...tarjeta.lineas, tarjeta.rotulo]) expect(publicado).toContain(escaparXml(t));
    expect(publicado).toContain("llama al 123");
  });

  it("es accesible: título, descripción con todo el texto, y texto real (no trazos)", () => {
    expect(svg).toMatch(/<title id="titulo">/);
    const desc = svg.match(/<desc id="descripcion">([\s\S]*?)<\/desc>/)![1];
    for (const l of tarjeta.lineas) expect(desc).toContain(escaparXml(l));
    expect(svg).not.toMatch(/<image|<path/);
  });

  it("no depende de la fecha ni del azar: dos generaciones son idénticas", () => {
    expect(tarjetaComoSvg(construirTarjeta())).toBe(svg);
  });

  it("el rojo aparece solo en la franja del número de emergencia", () => {
    expect(svg.match(/#b42318/gi)).toHaveLength(1);
  });

  it("sin recursos de terceros ni scripts", () => {
    expect(svg.replace("http://www.w3.org/2000/svg", "")).not.toMatch(/https?:|<script|href=/i);
  });
});

describe("envolverTexto / escaparXml", () => {
  it("no corta palabras y respeta el máximo salvo palabras más largas", () => {
    expect(envolverTexto("uno dos tres cuatro", 9)).toEqual(["uno dos", "tres", "cuatro"]);
    expect(envolverTexto("extraordinariamente corto", 5)).toEqual(["extraordinariamente", "corto"]);
  });
  it("escapa XML", () => {
    expect(escaparXml(`a&b<c>"d"`)).toBe("a&amp;b&lt;c&gt;&quot;d&quot;");
  });
});
