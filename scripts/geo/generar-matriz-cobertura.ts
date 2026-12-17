/**
 * ETL geográfico (T3.1): descarga un snapshot, mide cobertura y tamaños reales, aplica el gate de
 * calidad y escribe la matriz. NO toca la base de datos ni el código de la app.
 *
 * Uso:
 *   npx tsx scripts/geo/generar-matriz-cobertura.ts [--cache <dir>] [--reusar-cache] [--salida <dir>] [--previa <matriz.json>]
 * Por defecto: caché en el directorio temporal del sistema; salida en scripts/geo/salida;
 * `--previa` por defecto es la matriz que ya esté en la salida (para el gate de volumen).
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { construirMatriz, medirPaisesJson } from "./cobertura";
import { descargarDane, descargarGeonames, verificarLicencias } from "./descargar";
import { evaluarGate } from "./gate-calidad";
import { parsearAdmin1, parsearAdmin2, parsearCountryInfo } from "./parsear-geonames";
import { parsearMunicipiosDane } from "./parsear-dane";
import { renderizarMatrizMarkdown, resumenPorNivel } from "./renderizar-matriz";
import type { FilaCobertura } from "./tipos";

function opcion(args: string[], nombre: string): string | undefined {
  const i = args.indexOf(nombre);
  return i >= 0 ? args[i + 1] : undefined;
}

async function leerMatrizPrevia(ruta: string): Promise<Pick<FilaCobertura, "iso2" | "n1" | "n2">[] | undefined> {
  try {
    const json = JSON.parse(await readFile(ruta, "utf8")) as { filas?: FilaCobertura[] };
    return json.filas;
  } catch {
    return undefined;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const aqui = path.dirname(fileURLToPath(import.meta.url));
  const dirCache = opcion(args, "--cache") ?? path.join(os.tmpdir(), "puente-geo-cache");
  const dirSalida = opcion(args, "--salida") ?? path.join(aqui, "salida");
  const rutaJson = path.join(dirSalida, "matriz-cobertura.json");
  const reusarCache = args.includes("--reusar-cache");

  console.log("Descargando snapshot (GeoNames: 3 archivos chicos; DANE: DIVIPOLA)...");
  const gn = await descargarGeonames(dirCache, reusarCache);
  const dane = await descargarDane(dirCache, reusarCache);
  console.log("Re-verificando licencias en las fuentes...");
  const licenciasVerificadas = await verificarLicencias();

  const paises = parsearCountryInfo(gn.get("countryInfo.txt")!.texto);
  const admin1 = parsearAdmin1(gn.get("admin1CodesASCII.txt")!.texto);
  const admin2 = parsearAdmin2(gn.get("admin2Codes.txt")!.texto);
  const municipiosDane = parsearMunicipiosDane(JSON.parse(dane.texto));

  const filas = construirMatriz({
    paises: paises.filas,
    admin1: admin1.filas,
    admin2: admin2.filas,
    municipiosDane: municipiosDane.filas,
  });
  const snapshot = [...gn.values(), dane].map((a) => a.rastro);
  const gate = evaluarGate({
    paises, admin1, admin2, municipiosDane, matriz: filas, snapshot, licenciasVerificadas,
    ahora: new Date(),
    matrizPrevia: await leerMatrizPrevia(opcion(args, "--previa") ?? rutaJson),
  });

  const generadoEn = new Date().toISOString();
  const paisesJson = medirPaisesJson(paises.filas);
  await mkdir(dirSalida, { recursive: true });
  await writeFile(
    rutaJson,
    JSON.stringify({ generadoEn, snapshot, licenciasVerificadas, gate, resumen: resumenPorNivel(filas), paisesJson, filas }, null, 2) + "\n",
  );
  await writeFile(
    path.join(dirSalida, "matriz-cobertura.md"),
    renderizarMatrizMarkdown({ generadoEn, filas, gate, paisesJson }),
  );

  console.log(`Matriz: ${filas.length} países. Gate: ${gate.estado}. Salida: ${dirSalida}`);
  for (const v of gate.verificaciones) console.log(`  [${v.estado}] ${v.dimension}: ${v.detalle}`);
  if (gate.estado === "falla") process.exitCode = 1;
}

main().catch((e) => {
  console.error("ETL geográfico falló:", (e as Error).message);
  process.exit(1);
});
