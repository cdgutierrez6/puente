import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { encontrarJerga } from "@/content/glosario";
import { SUPERFICIES_PERSONA_AFECTADA } from "./superficies";
import { RAIZ, archivosFuente, encontrarEmojis, leer, relativa, textosVisibles } from "./utiles";

/**
 * INVARIANTE: las pantallas de persona afectada no llevan emojis ni jerga ni promesas.
 * La lista de jerga NO se duplica aquí: es JERGA_PROHIBIDA/PROMESAS_PROHIBIDAS de glosario.ts
 * (una sola fuente de verdad); este test solo la aplica al texto visible de cada superficie.
 */

const archivos = SUPERFICIES_PERSONA_AFECTADA.flatMap(archivosFuente);

/**
 * DEUDA CONOCIDA de la interfaz v1 (REGLA #6.0: no se borra ni se reduce lo existente; la v1
 * sigue como está mientras PUENTE_UI=v1). Son emojis que ya estaban antes de este invariante.
 * Es un TRINQUETE: la lista solo puede ENCOGER. Si un archivo de aquí queda limpio, el test
 * "la deuda sigue siendo real" falla y obliga a quitarlo de la lista; si aparece un emoji en
 * cualquier archivo que NO esté aquí, falla el test de abajo. DECISIÓN PENDIENTE de Cristian:
 * sustituirlos por los iconos SVG de src/components/ui en la v1 (cambia la v1 visible).
 */
export const EMOJIS_V1_CONOCIDOS = [
  "src/components/solicitar/Confirmacion.tsx",
  "src/components/solicitar/FormularioSolicitud.tsx",
  "src/components/solicitar/MensajeCampo.tsx",
] as const;
const esDeudaV1 = (ruta: string) => (EMOJIS_V1_CONOCIDOS as readonly string[]).includes(relativa(ruta));

describe("superficies de persona afectada: sin emojis", () => {
  it("encuentra archivos que revisar (el mapa de superficies no está vacío)", () => {
    expect(archivos.length).toBeGreaterThan(10);
  });

  it.each(archivos.filter((a) => !esDeudaV1(a)).map((a) => [relativa(a), a]))(
    "%s no contiene emojis",
    (_nombre, ruta) => {
      expect(encontrarEmojis(leer(ruta))).toEqual([]);
    },
  );

  it.each(EMOJIS_V1_CONOCIDOS.map((r) => [r]))(
    "la deuda de emojis v1 sigue siendo real en %s (si ya está limpio, quítalo de la lista)",
    (ruta) => {
      expect(encontrarEmojis(leer(join(RAIZ, ruta))).length).toBeGreaterThan(0);
    },
  );

  // Caso negativo: sin esto no sabríamos que el detector funciona.
  it("NEGATIVO: detecta emojis sueltos, compuestos y banderas", () => {
    expect(encontrarEmojis("Ayuda 🆘")).toEqual(["🆘"]);
    expect(encontrarEmojis("Listo ✅ y ⚠️")).toEqual(expect.arrayContaining(["✅", "⚠"]));
    expect(encontrarEmojis("🇨🇴").length).toBeGreaterThan(0);
  });

  it("no da falsos positivos con tildes, ñ, comillas, flechas ni (c)", () => {
    expect(encontrarEmojis("Atención: ¿dónde estás? → «aquí» © 2026 — niño")).toEqual([]);
  });
});

describe("superficies de persona afectada: sin jerga ni promesas", () => {
  const conTexto = archivos.map((a) => [relativa(a), a] as const);

  it.each(conTexto)("%s no muestra jerga ni promesas de rescate", (_nombre, ruta) => {
    const hallazgos = textosVisibles(leer(ruta)).flatMap((t) =>
      encontrarJerga(t).map((palabra) => `"${palabra}" en «${t.slice(0, 60)}»`),
    );
    expect(hallazgos).toEqual([]);
  });

  // Casos negativos: el extractor debe VER el texto roto y callar ante el código legítimo.
  it("NEGATIVO: ve la jerga en texto JSX y en literales", () => {
    const roto = `export const A = () => <p>Tu token de triage está listo</p>;
      const mensaje = "Pronto llegará la ayuda en camino";`;
    const palabras = textosVisibles(roto).flatMap(encontrarJerga);
    expect(palabras).toEqual(expect.arrayContaining(["token", "triage", "pronto llegará", "en camino"]));
  });

  it("no confunde identificadores, rutas ni clases con texto visible", () => {
    const codigo = `import { token } from "@/lib/token";
      const ruta = "/seguimiento/token";
      const clase = "min-h-[48px] bg-papel";
      const { token: t } = params; // el token viaja en la URL
      /* relay interno */`;
    expect(textosVisibles(codigo).flatMap(encontrarJerga)).toEqual([]);
  });
});
