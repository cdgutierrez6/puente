// Pruebas de la parte pura del chequeo de drift. Lo importante: el descarte del falso positivo de
// Prisma NO puede convertirse en un agujero. Un índice que de verdad falta, o cualquier otro
// cambio de schema sin migración, tiene que seguir poniendo el CI en rojo.
import { describe, expect, it } from "vitest";
import { evaluarDrift, FALSO_POSITIVO_RUTA, indiceUsaTextPatternOps, sentenciasDelScript } from "./verificar-drift-schema";

// Salida real de `prisma migrate diff --script` sobre la BD migrada (copiada del CI).
const PAR_CONOCIDO = `-- DropIndex
DROP INDEX "geo_unidad_ruta_idx";

-- CreateIndex
CREATE INDEX "geo_unidad_ruta_idx" ON "geo_unidad"("ruta" text_pattern_ops);
`;

describe("evaluarDrift", () => {
  it("sin diferencias: el script vacío de Prisma no es drift", () => {
    expect(evaluarDrift("-- This is an empty migration.\n")).toEqual({ diferencias: [], descartoFalsoPositivo: false });
  });

  it("descarta el par DropIndex/CreateIndex de text_pattern_ops y avisa que lo hizo", () => {
    expect(evaluarDrift(PAR_CONOCIDO)).toEqual({ diferencias: [], descartoFalsoPositivo: true });
  });

  it("el par conocido NO esconde otro cambio que venga con él", () => {
    const conOtro = `${PAR_CONOCIDO}\n-- AlterTable\nALTER TABLE "caso" ADD COLUMN "nueva" TEXT;\n`;
    const r = evaluarDrift(conOtro);
    expect(r.descartoFalsoPositivo).toBe(true);
    expect(r.diferencias).toEqual(['ALTER TABLE "caso" ADD COLUMN "nueva" TEXT']);
  });

  it("un DROP sin su CREATE es un índice que de verdad sobra: sigue siendo drift", () => {
    const soloDrop = '-- DropIndex\nDROP INDEX "geo_unidad_ruta_idx";\n';
    expect(evaluarDrift(soloDrop)).toEqual({ diferencias: [FALSO_POSITIVO_RUTA[0]], descartoFalsoPositivo: false });
  });

  it("un CREATE sin su DROP es un índice que de verdad falta: sigue siendo drift", () => {
    const soloCreate = `-- CreateIndex\n${FALSO_POSITIVO_RUTA[1]};\n`;
    expect(evaluarDrift(soloCreate).diferencias).toEqual([FALSO_POSITIVO_RUTA[1]]);
  });

  it("un índice parecido pero con otra clase de operador NO se descarta", () => {
    const otro = PAR_CONOCIDO.replace("text_pattern_ops", "varchar_pattern_ops");
    expect(evaluarDrift(otro).descartoFalsoPositivo).toBe(false);
    expect(evaluarDrift(otro).diferencias).toHaveLength(2);
  });

  it("cualquier cambio de schema sin migración se reporta", () => {
    const r = evaluarDrift('-- CreateTable\nCREATE TABLE "nueva" (\n  "id" TEXT NOT NULL\n);\n');
    expect(r.diferencias).toHaveLength(1);
    expect(r.descartoFalsoPositivo).toBe(false);
  });
});

describe("sentenciasDelScript", () => {
  it("ignora comentarios y normaliza espacios y saltos de línea", () => {
    expect(sentenciasDelScript('-- c\nCREATE   TABLE "a" (\n  "x" INT\n);\n')).toEqual(['CREATE TABLE "a" ( "x" INT )']);
  });
});

describe("indiceUsaTextPatternOps", () => {
  it("exige la clase de operador en la definición real del índice", () => {
    expect(indiceUsaTextPatternOps('CREATE INDEX geo_unidad_ruta_idx ON public.geo_unidad USING btree (ruta text_pattern_ops)')).toBe(true);
    expect(indiceUsaTextPatternOps("CREATE INDEX geo_unidad_ruta_idx ON public.geo_unidad USING btree (ruta)")).toBe(false);
    expect(indiceUsaTextPatternOps(undefined)).toBe(false);
  });
});
