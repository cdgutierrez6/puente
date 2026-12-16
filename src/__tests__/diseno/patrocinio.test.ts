import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LAYOUTS_ENVOLVENTES, PAGINAS_DE_EMERGENCIA } from "./superficies";
import { archivosQueCargaLaRuta, encontrarPatrocinio, leer, relativa, sinComentarios } from "./utiles";

/**
 * INVARIANTE: ninguna pantalla de emergencia (solicitar, seguimiento, y /sos cuando exista)
 * muestra patrocinio, donaciones o marcas de empresa. Quien está en apuros no debe ver una
 * petición de dinero ni un logo comercial, y nadie debe poder pensar que "ayuda" = "patrocina".
 *
 * Se revisa la SUPERFICIE REAL: la página, los layouts que la envuelven y todo lo que importan.
 */

const paginas = PAGINAS_DE_EMERGENCIA.filter(existsSync);

/**
 * Hallazgos de patrocinio en el CÓDIGO (sin comentarios) de un conjunto de archivos. Se mira el
 * código entero y no solo el texto visible: una cadena suelta como "Sponsors" o un identificador
 * `TarjetaPatrocinador` también delatan un patrocinador colado.
 */
function hallazgos(archivos: string[]): string[] {
  return archivos.flatMap((a) => encontrarPatrocinio(sinComentarios(leer(a))).map((r) => `${relativa(a)}: /${r}/`));
}

describe("sin patrocinio en rutas de emergencia", () => {
  it("existen páginas de emergencia que revisar", () => {
    expect(paginas.length).toBeGreaterThanOrEqual(2);
  });

  it.each(paginas.map((p) => [relativa(p), p]))("%s: ni la página ni lo que carga habla de patrocinio", (_n, pagina) => {
    const superficie = [...new Set([...archivosQueCargaLaRuta(pagina), ...LAYOUTS_ENVOLVENTES.flatMap(archivosQueCargaLaRuta)])];
    expect(hallazgos(superficie)).toEqual([]);
  });

  it.each(paginas.map((p) => [relativa(p), p]))("%s: no importa módulos de patrocinio/apoyo", (_n, pagina) => {
    const importados = archivosQueCargaLaRuta(pagina).map(relativa);
    expect(importados.filter((r) => /patrocin|sponsor|apoyo|donaci/i.test(r))).toEqual([]);
  });

  it.each(paginas.map((p) => [relativa(p), p]))("%s: no enlaza a GitHub Sponsors en ningún href", (_n, pagina) => {
    for (const archivo of archivosQueCargaLaRuta(pagina)) {
      expect(sinComentarios(leer(archivo)), relativa(archivo)).not.toMatch(/github\.com\/sponsors/i);
    }
  });

  // Casos negativos: el detector tiene que saltar con cada forma de colar un patrocinador.
  it("NEGATIVO: detecta patrocinio en texto, enlaces y variantes", () => {
    expect(encontrarPatrocinio("Con el patrocinio de Acme")).not.toEqual([]);
    expect(encontrarPatrocinio("Become a Sponsor")).not.toEqual([]);
    expect(encontrarPatrocinio("Dona hoy")).not.toEqual([]);
    expect(encontrarPatrocinio("Haz una donación económica")).not.toEqual([]);
    expect(encontrarPatrocinio("Apóyanos con una donación")).not.toEqual([]);
    expect(encontrarPatrocinio("https://github.com/sponsors/alguien")).not.toEqual([]);
  });

  it("NEGATIVO: ve un patrocinador escondido en un componente importado, no solo en la página", () => {
    const rota = `export const Aside = () => <aside>Patrocinado por Acme</aside>;`;
    expect(hallazgos([])).toEqual([]);
    expect(encontrarPatrocinio(sinComentarios(rota))).not.toEqual([]);
    expect(encontrarPatrocinio(sinComentarios(`const t = "Sponsors";`))).not.toEqual([]);
    expect(encontrarPatrocinio(sinComentarios(`// Patrocinio: solo en comentario\nconst x = 1;`))).toEqual([]);
  });

  it("no se queja del vocabulario de ayuda legítimo", () => {
    expect(encontrarPatrocinio("Llama al 123. Una persona voluntaria puede ayudarte a pedir apoyo.")).toEqual([]);
    expect(encontrarPatrocinio("Quiero donar o llevar ayuda, ¿cómo lo hago sin estorbar?")).toEqual([]);
    expect(encontrarPatrocinio("Cuéntanos qué necesitas y dónde estás")).toEqual([]);
  });
});
