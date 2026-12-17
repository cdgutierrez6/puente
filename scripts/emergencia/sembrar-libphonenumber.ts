/**
 * Descarga ShortNumberMetadata.xml de libphonenumber FIJADO A UN COMMIT (no a master) y escribe
 * el JSON base con confianza "media" en scripts/emergencia/salida/. NO modifica src/: el humano
 * revisa y cura antes de promover un país a confianza "alta".
 *
 * Uso: LIBPHONENUMBER_COMMIT=<sha> npx tsx scripts/emergencia/sembrar-libphonenumber.ts
 * Licencia de los datos: Apache-2.0 (conservar aviso y NOTICE de libphonenumber).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { extraerRegistrosMedia } from "./extraer-libphonenumber";

const commit = process.env.LIBPHONENUMBER_COMMIT;
if (!commit || !/^[0-9a-f]{40}$/.test(commit)) {
  console.error("Falta LIBPHONENUMBER_COMMIT (sha de 40 caracteres): no se siembra desde una rama móvil.");
  process.exit(1);
}

const url = `https://raw.githubusercontent.com/google/libphonenumber/${commit}/resources/ShortNumberMetadata.xml`;

function sumarMeses(fecha: Date, meses: number) {
  const d = new Date(fecha);
  d.setUTCMonth(d.getUTCMonth() + meses);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!respuesta.ok) throw new Error(`No se pudo descargar ${url}: ${respuesta.status}`);
  const hoy = new Date();
  const registros = extraerRegistrosMedia(await respuesta.text(), hoy.toISOString().slice(0, 10), sumarMeses(hoy, 6), url);
  await mkdir("scripts/emergencia/salida", { recursive: true });
  await writeFile("scripts/emergencia/salida/semilla-libphonenumber.json", JSON.stringify(registros, null, 2) + "\n");
  console.log(`${registros.length} países sembrados con confianza media.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
