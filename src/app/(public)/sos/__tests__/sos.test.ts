import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SosPage from "../page";
import { TODOS_LOS_TEXTOS_SOS, TEXTO_NO_REEMPLAZA } from "@/components/sos/textos";
import { TEXTO_NO_REGISTRADA } from "@/content/solicitud-no-registrada";
import { encontrarJerga } from "@/content/glosario";

const RAIZ = process.cwd();
const CARPETAS_SOS = ["src/app/(public)/sos", "src/components/sos", "src/lib/pluscode.ts"];

async function paginaHtml(pais?: string): Promise<string> {
  const el = await SosPage({ searchParams: Promise.resolve(pais !== undefined ? { pais } : {}) });
  return renderToStaticMarkup(createElement("div", null, el));
}

const texto = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

/** Archivos de código de producción (sin tests) de las rutas de /sos. */
function archivosDeProduccion(): string[] {
  const salida: string[] = [];
  const visitar = (ruta: string) => {
    const abs = join(RAIZ, ruta);
    if (statSync(abs).isDirectory()) {
      for (const hijo of readdirSync(abs)) if (hijo !== "__tests__") visitar(join(ruta, hijo));
    } else if (/\.(ts|tsx)$/.test(ruta)) salida.push(ruta);
  };
  CARPETAS_SOS.forEach(visitar);
  return salida;
}

describe("/sos nivel 0: primer elemento enfocable", () => {
  it("es el enlace tel: al número de emergencias", async () => {
    const html = await paginaHtml();
    const main = html.slice(html.indexOf("<main"));
    const primero = main.match(/<(a|button|input|select|textarea|summary)\b[^>]*>/);
    expect(primero?.[1]).toBe("a");
    expect(primero?.[0]).toContain('href="tel:123"');
  });

  it("?pais= presente pero ilegible o desconocido falla CERRADO: 112, nunca el 123 (igual que /solicitar)", async () => {
    for (const malo of ["ZZ", "MEX", "<script>", "1a"]) {
      const html = await paginaHtml(malo);
      expect(html, malo).toContain('href="tel:112"');
      expect(html, malo).not.toContain('href="tel:123"');
    }
  });

  it("?pais= VACÍO (Next entrega \"\") es Colombia: no expresa ninguna intención, igual que la ausencia", async () => {
    expect(await paginaHtml("")).toContain('href="tel:123"');
  });

  it("?pais=COL (alias ISO3 de Colombia) sigue siendo Colombia", async () => {
    expect(await paginaHtml("COL")).toContain('href="tel:123"');
  });

  it("sin número confiable se ofrece 112 y 911, y la primera llamada sigue siendo lo primero", async () => {
    const html = await paginaHtml("FR");
    const main = html.slice(html.indexOf("<main"));
    const primero = main.match(/<(a|button|input|select|textarea|summary)\b[^>]*>/);
    expect(primero?.[0]).toContain('href="tel:112"');
    expect(html).toContain('href="tel:911"');
    expect(html).not.toContain('href="tel:123"');
  });
});

describe("/sos nivel 0: copy fijo y Do No Harm", () => {
  it("dice que no reemplaza la línea de emergencias y que no hay respuesta asegurada", async () => {
    const t = texto(await paginaHtml());
    expect(t).toContain(TEXTO_NO_REEMPLAZA);
    expect(t).toContain("no puede asegurar que alguien te responda");
  });

  it("fuera de Colombia dice explícitamente que no se registró nada", async () => {
    expect(texto(await paginaHtml("MX"))).toContain(TEXTO_NO_REGISTRADA);
  });

  it("jamás promete rescate, tiempos ni ayuda en camino; sin jerga", async () => {
    const todo = [texto(await paginaHtml()), texto(await paginaHtml("FR")), ...TODOS_LOS_TEXTOS_SOS].join(" ");
    expect(encontrarJerga(todo)).toEqual([]);
    expect(todo).not.toMatch(/en camino|ayuda llega|llegar[áa] (ayuda|alguien)|te rescat|a salvo|minutos? (para|en) llegar/i);
  });

  it("no tiene botón 'Avisar a Puente' ni 'pánico' (no existe SOS_ATENCION)", async () => {
    const t = texto(await paginaHtml());
    expect(t).not.toMatch(/avisar a puente/i);
    expect(t).not.toMatch(/p[áa]nico/i);
  });

  it("no lleva patrocinio, donaciones ni enlaces a /apoyar", async () => {
    const html = await paginaHtml();
    expect(html).not.toMatch(/apoyar|sponsor|donar|donaci|patrocin|para-empresas/i);
  });

  it("no usa el rojo fuera de la llamada de emergencia", async () => {
    const html = await paginaHtml();
    const conRojo = html.match(/<(a|button)\b[^>]*color-emergencia[^>]*>/g) ?? [];
    expect(conRojo.length).toBeGreaterThan(0);
    for (const e of conRojo) expect(e).toContain("tel:");
  });
});

describe("/sos nivel 0: no persiste, no usa servidor, no entra al mapa ni a exportes", () => {
  const archivos = archivosDeProduccion();

  it("encontró los archivos a revisar", () => {
    expect(archivos.length).toBeGreaterThanOrEqual(6);
  });

  it("no importa base de datos, núcleo del servidor ni acciones de servidor", () => {
    for (const f of archivos) {
      const src = readFileSync(join(RAIZ, f), "utf8");
      expect(src, f).not.toMatch(/@\/lib\/db|@prisma|@\/core\/|"use server"|next\/headers/);
    }
  });

  it("no hace peticiones ni guarda nada en el navegador", () => {
    for (const f of archivos) {
      const src = readFileSync(join(RAIZ, f), "utf8");
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|sessionStorage|indexedDB|document\.cookie/);
    }
  });

  it("ninguna ruta de mapa ni de exportes referencia /sos", () => {
    const carpetas = ["src/app/(public)/mapa", "src/components/mapa", "src/core/export", "src/app/api/export"];
    const revisar = (ruta: string) => {
      let abs: string;
      try {
        abs = join(RAIZ, ruta);
        statSync(abs);
      } catch {
        return;
      }
      if (statSync(abs).isDirectory()) readdirSync(abs).forEach((h) => revisar(join(ruta, h)));
      else if (/\.(ts|tsx)$/.test(ruta) && !ruta.includes("__tests__")) {
        expect(readFileSync(abs, "utf8"), ruta).not.toMatch(/["'`]\/sos\b|components\/sos/);
      }
    };
    carpetas.forEach(revisar);
  });
});
