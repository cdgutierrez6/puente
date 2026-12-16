import { describe, it, expect } from "vitest";
import { construirSnapshotGeo, type EntradaConstruccion } from "../construir";
import { PRESUPUESTO_BYTES_ARCHIVO, UMBRAL_SHARDS, type ArchivoPais } from "../formato";
import { archivoPais, archivoShard } from "../rutas";

const FUENTE = { fuente: "DANE", licencia: "ejemplo-licencia", atribucion: "ejemplo-atribucion" };
const base = (unidades: EntradaConstruccion["unidades"], extra: Partial<EntradaConstruccion> = {}): EntradaConstruccion => ({
  version: "2026-12-15",
  generadoEn: "2026-12-15T00:00:00Z",
  unidades,
  fuentes: { CO: FUENTE, XX: FUENTE },
  ...extra,
});
const u = (ruta: string, nombre: string) => ({ paisIso2: ruta.slice(0, 2), ruta, nombre });

describe("construirSnapshotGeo", () => {
  it("agrupa ADM2 bajo su ADM1, ordenado por código, y es determinista", () => {
    const unidades = [u("CO", "Colombia"), u("CO/05", "Antioquia"), u("CO/05/05002", "B"), u("CO/05/05001", "A"), u("CO/11", "Bogotá")];
    const a = construirSnapshotGeo(base(unidades));
    const b = construirSnapshotGeo(base([...unidades].reverse()));
    const co = JSON.parse(a.archivos.get(archivoPais("2026-12-15", "CO"))!) as ArchivoPais;
    expect(co.particionado).toBe(false);
    if (!co.particionado) expect(co.grupos["05"]).toEqual([["05001", "A"], ["05002", "B"]]);
    expect(a.archivos.get(archivoPais("2026-12-15", "CO"))).toBe(b.archivos.get(archivoPais("2026-12-15", "CO")));
    expect(a.manifiesto.paises[0].sha256).toBe(b.manifiesto.paises[0].sha256);
  });

  it("parte el país en shards por ADM1 al superar el umbral", () => {
    const s = construirSnapshotGeo(
      base([u("XX/1", "Uno"), u("XX/1/a", "A"), u("XX/1/b", "B"), u("XX/2", "Dos"), u("XX/2/c", "C")], { umbralShards: 2 }),
    );
    const entrada = s.manifiesto.paises[0];
    expect(entrada.particionado).toBe(true);
    expect(entrada.totalAdm2).toBe(3);
    expect(JSON.parse(s.archivos.get(archivoShard("2026-12-15", "XX", "1"))!).filas).toEqual([["a", "A"], ["b", "B"]]);
    expect(JSON.parse(s.archivos.get(archivoPais("2026-12-15", "XX"))!).grupos).toBeUndefined();
  });

  it("no publica un país sin licencia y atribución", () => {
    expect(() => construirSnapshotGeo(base([u("CO/05", "Antioquia")], { fuentes: {} }))).toThrow(/licencia/);
  });

  it("rechaza ADM2 huérfano, duplicados y nombres con caracteres de control", () => {
    expect(() => construirSnapshotGeo(base([u("CO/05/05001", "A")]))).toThrow(/huérfano/);
    expect(() => construirSnapshotGeo(base([u("CO/05", "A"), u("CO/05", "B")]))).toThrow(/duplicado/);
    expect(() => construirSnapshotGeo(base([u("CO/05", "A\nB")]))).toThrow(/Nombre inválido/);
  });

  it("rechaza una versión que pueda escaparse del directorio", () => {
    expect(() => construirSnapshotGeo(base([], { version: "../x" }))).toThrow(/Versión/);
  });

  it("un país del tamaño de Colombia (SINTÉTICO, ~1.120 municipios con nombres de ~10 letras; el tamaño REAL se mide con los datos DANE) cabe en el presupuesto de bytes", () => {
    const unidades = [];
    for (let d = 1; d <= 33; d++) {
      const dd = String(d).padStart(2, "0");
      unidades.push(u(`CO/${dd}`, `Depto ejemplo ${dd}`));
      for (let m = 1; m <= 34; m++) unidades.push(u(`CO/${dd}/${dd}${String(m).padStart(3, "0")}`, `Municipio${m}`));
    }
    const s = construirSnapshotGeo(base(unidades));
    const e = s.manifiesto.paises[0];
    expect(e.totalAdm2).toBeLessThanOrEqual(UMBRAL_SHARDS);
    expect(e.particionado).toBe(false);
    expect(e.bytes).toBeLessThanOrEqual(PRESUPUESTO_BYTES_ARCHIVO);
  });
});
