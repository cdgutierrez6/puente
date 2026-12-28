import { describe, expect, it } from "vitest";
import { FRANJA_AVISO, LIENZO, PANEL_CAMARA, SUBTITULOS } from "../lib/config.mjs";
import { disposicion } from "../lib/disposicion.mjs";
import { aAss, cubrirEscena, dividirEnBloques, dividirOraciones, partirEnLineas, parsearSrt, planificarBloques } from "../lib/subtitulos.mjs";

const LARGO =
  "Puente no reemplaza la línea de emergencias, no puede asegurar que alguien te responda, todavía no recibe avisos de peligro desde esta página, y por eso la llamada va primero. " +
  "Si estás en peligro, llama al 123. Esta licencia es AGPL-3.0, código abierto con protección contra clones cerrados.";

describe("segmentación en cláusulas", () => {
  it("cada bloque cabe en maxLineas líneas de maxCaracteresLinea", () => {
    for (const b of dividirEnBloques(LARGO)) {
      expect(b.length).toBeLessThanOrEqual(SUBTITULOS.maxLineas);
      for (const l of b) expect(l.length).toBeLessThanOrEqual(SUBTITULOS.maxCaracteresLinea);
    }
  });

  it("no se pierde ni se inventa texto", () => {
    expect(dividirEnBloques(LARGO).map((b) => b.join(" ")).join(" ")).toBe(LARGO);
  });

  it("una oración que cabe en un bloque nunca se parte", () => {
    const bloques = dividirEnBloques("Si estás en peligro, llama al 123. Puente es una demo técnica.");
    expect(bloques.map((b) => b.join(" "))).toEqual(["Si estás en peligro, llama al 123.", "Puente es una demo técnica."]);
  });

  it("los cortes caen en cláusulas (tras coma), no a mitad de una frase, cuando se puede", () => {
    const bloques = dividirEnBloques(LARGO).map((b) => b.join(" "));
    const oracion1 = bloques.filter((b, i) => i < bloques.length - 2);
    for (const b of oracion1.slice(0, -1)) expect(b).toMatch(/[,.;:]$/);
  });

  it("una cláusula larguísima sin comas se parte en piezas parejas, sin palabra huérfana ni terminar en conector", () => {
    const larga = "Puente no puede asegurar que alguien te responda y todavía no recibe avisos de peligro desde esta página ni conoce tu ubicación real";
    const piezas = dividirEnBloques(larga).map((b) => b.join(" "));
    expect(piezas.length).toBeGreaterThan(1);
    expect(piezas.join(" ")).toBe(larga);
    expect(Math.min(...piezas.map((p) => p.length))).toBeGreaterThanOrEqual(Math.max(...piezas.map((p) => p.length)) * 0.5);
    for (const p of piezas.slice(0, -1)) expect(p).not.toMatch(/ (y|o|que|de|a|en)$/);
  });

  it("'3.0' no parte la oración", () => {
    expect(dividirOraciones("Es AGPL-3.0 y abierto. Otra.")).toEqual(["Es AGPL-3.0 y abierto.", "Otra."]);
  });

  it("partirEnLineas reparte parejo, prefiere la coma y devuelve null si no cabe", () => {
    expect(partirEnLineas("Hola mundo, esto es una prueba", 20)).toEqual(["Hola mundo,", "esto es una prueba"]);
    expect(partirEnLineas("corto")).toEqual(["corto"]);
    expect(partirEnLineas("a".repeat(100))).toBeNull();
  });
});

describe("tiempos de subtítulos", () => {
  it("sin frases: contiguos, sin huecos, y el último termina al acabar la narración", () => {
    const b = planificarBloques(LARGO, 0.2, 20);
    expect(b[0].inicio).toBeCloseTo(0.2);
    for (let i = 1; i < b.length; i++) expect(b[i].inicio).toBeCloseTo(b[i - 1].fin, 6);
    expect(b.at(-1).fin).toBeCloseTo(20.2);
  });

  it("con frases: cada oración arranca cuando la voz la empieza", () => {
    const frases = [{ inicio: 0.1 }, { inicio: 9 }, { inicio: 13 }];
    const b = planificarBloques(LARGO, 0.2, 20, frases);
    const arranques = b.map((x) => x.inicio);
    expect(arranques).toContainEqual(expect.closeTo(9.2, 6));
    expect(arranques).toContainEqual(expect.closeTo(13.2, 6));
    for (let i = 1; i < b.length; i++) expect(b[i].inicio).toBeCloseTo(b[i - 1].fin, 6);
  });

  it("si las frases no coinciden con las oraciones, cae al reparto por caracteres", () => {
    expect(planificarBloques(LARGO, 0, 20, [{ inicio: 0 }])).toEqual(planificarBloques(LARGO, 0, 20));
  });

  it("parsea el SRT de edge-tts", () => {
    const srt = "1\n00:00:00,100 --> 00:00:02,900\nHola.\n\n2\n00:00:02,850 --> 00:00:07,237\nAdiós.\n";
    expect(parsearSrt(srt)).toEqual([{ inicio: 0.1, fin: 2.9 }, { inicio: 2.85, fin: 7.237 }]);
  });
});

describe("ASS", () => {
  const bloques = [{ inicio: 0.2, fin: 3, lineas: ["Hola"] }];
  const tamanoDe = (ass, estilo) => Number(new RegExp(`Style: ${estilo},Arial,(\\d+)`).exec(ass)[1]);

  it("el rótulo es de al menos 18 px y dura toda la escena", () => {
    const ass = aAss(bloques, 10, "Voz sintética (IA)", { tipo: "movil", tema: "Tema" });
    expect(tamanoDe(ass, "Aviso")).toBeGreaterThanOrEqual(18);
    expect(ass).toContain("0:00:00.00,0:00:10.00,Aviso");
    expect(FRANJA_AVISO.tamanoFuente).toBeGreaterThanOrEqual(18);
  });

  it("en móvil los subtítulos quedan en el panel, a la izquierda del teléfono", () => {
    const ass = aAss(bloques, 10, "x", { tipo: "movil", tema: "Título del tema" });
    const m = /Style: SubMovil,.*,1,(\d+),(\d+),\d+,1$/m.exec(ass);
    const [margenIzq, margenDer] = [Number(m[1]), Number(m[2])];
    expect(LIENZO.ancho - margenDer).toBeLessThan(disposicion("movil").tel.x);
    expect(margenIzq).toBeGreaterThan(0);
    expect(ass).toContain("Título del tema");
  });

  it("escritorio usa el subtítulo ancho de siempre, sin panel", () => {
    expect(aAss(bloques, 10, "x", { tipo: "escritorio" })).not.toContain("SubMovil");
  });
});

describe("ajuste de líneas: invariantes y errores", () => {
  const MAX = SUBTITULOS.maxCaracteresLinea;

  it("una palabra más larga que la línea FALLA con el fragmento (no sale un subtítulo desbordado)", () => {
    const larga = "x".repeat(60);
    expect(() => dividirEnBloques(`Mira ${larga} ahora`)).toThrow(/imposible de ajustar/);
    expect(() => dividirEnBloques(`https://ejemplo.org/${"a".repeat(55)}`)).toThrow(/palabra o URL demasiado larga/);
  });

  it("propiedad: con textos aleatorios (semilla fija) cada línea cabe, hay a lo sumo 2 y no se pierde texto", () => {
    let semilla = 12345;
    const azar = (n) => ((semilla = (semilla * 1103515245 + 12345) % 2147483648), semilla % n);
    for (let caso = 0; caso < 200; caso++) {
      const palabras = Array.from({ length: 1 + azar(40) }, () => "a".repeat(1 + azar(15)));
      // comas y puntos aleatorios entre palabras: ejercitan cláusulas y oraciones
      const texto = palabras.map((p, i) => (i < palabras.length - 1 ? p + [" ", " ", ", ", ". "][azar(4)].trimEnd() : p)).join(" ") + ".";
      const bloques = dividirEnBloques(texto);
      for (const b of bloques) {
        expect(b.length).toBeLessThanOrEqual(SUBTITULOS.maxLineas);
        for (const l of b) expect(l.length).toBeLessThanOrEqual(MAX);
      }
      expect(bloques.flat().join(" ")).toBe(texto.replace(/\s+/g, " ").trim());
    }
  });

  it("al partir una cláusula larga prefiere cortar ANTES de un conector (no lo deja colgado al final)", () => {
    const [primero, segundo] = dividirEnBloques("La demostracion usa datos de ejemplo y no tiene ningun caso real por eso nada de lo que ves pertenece a una persona de verdad en Colombia");
    expect(primero.at(-1)).not.toMatch(/\bpor$/);
    expect(segundo[0]).toMatch(/^por eso/);
  });
});

describe("planificarBloques: ramas de tiempo", () => {
  const dos = "Uno dos tres. Cuatro cinco seis.";

  it("un inicio que retrocede se sujeta al anterior (bloques ordenados)", () => {
    const b = planificarBloques(dos, 0, 6, [{ inicio: 4 }, { inicio: 1 }]);
    for (let i = 1; i < b.length; i++) expect(b[i].inicio).toBeGreaterThanOrEqual(b[i - 1].inicio);
    expect(b[1].inicio).toBe(4);
  });

  it("un inicio posterior a la duración no hace pasar el bloque del final de la narración", () => {
    const b = planificarBloques(dos, 1, 6, [{ inicio: 3 }, { inicio: 99 }]);
    for (const x of b) expect(x.fin).toBeLessThanOrEqual(1 + 6);
    expect(b.at(-1).fin).toBe(7);
  });

  it("el último bloque termina exactamente donde termina la narración", () => {
    expect(planificarBloques(dos, 0.2, 5.5).at(-1).fin).toBeCloseTo(5.7, 9);
  });

  it("texto vacío no produce bloques; duración 0 no produce tiempos negativos ni invertidos", () => {
    expect(planificarBloques("", 0, 5)).toEqual([]);
    for (const x of planificarBloques("Hola mundo", 1, 0)) expect(x.fin).toBeGreaterThanOrEqual(x.inicio);
  });
});

describe("sin momentos sin subtítulo", () => {
  it("cubre la escena desde el primer fotograma hasta el último, sin tocar los cortes intermedios", () => {
    const b = cubrirEscena(planificarBloques("Uno dos tres. Cuatro cinco seis.", 0.2, 5), 8);
    expect(b[0].inicio).toBe(0);
    expect(b.at(-1).fin).toBe(8);
    expect(b[1].inicio).toBeCloseTo(b[0].fin, 6);
  });

  it("en el acercamiento las líneas son cortas para caber en el panel angosto", () => {
    const bloques = [{ inicio: 0, fin: 3, lineas: ["la persona abre Puente y toca", "«Instalar Puente en este celular»."] }];
    const ass = aAss(bloques, 3, "x", { tipo: "movil", tema: "T", camara: true });
    const texto = /Dialogue: 1,.*,SubMovil,,0,0,0,,(.*)$/m.exec(ass)[1];
    for (const linea of texto.split("\\N")) expect(linea.length).toBeLessThanOrEqual(PANEL_CAMARA.maxCaracteresSubtitulo + 12);
  });
});
