/**
 * Genera las variantes web de las ilustraciones de la portada (public/portada).
 * Uso: node scripts/imagenes-portada.mjs <carpeta con entrega.jpeg, acopio.jpeg y vecinos.jpeg>
 *
 * Los originales (varios MB, generados con IA) no se versionan. `sharp` llega como dependencia
 * opcional de Next; no copia EXIF ni otros metadatos a la salida. Los anchos deben coincidir con
 * ANCHOS en src/components/vitrina/imagenes.ts: un test comprueba que cada archivo exista.
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const NOMBRES = ["entrega", "acopio", "vecinos"];
const ANCHOS = [480, 800, 1200, 1600];
const FORMATOS = { avif: { quality: 48, effort: 6 }, webp: { quality: 68, effort: 6 } };
const SALIDA = "public/portada";

const origen = process.argv[2];
if (!origen) {
  console.error("Falta la carpeta de originales: node scripts/imagenes-portada.mjs <carpeta>");
  process.exit(1);
}

await mkdir(SALIDA, { recursive: true });
for (const nombre of NOMBRES) {
  for (const ancho of ANCHOS) {
    for (const [formato, opciones] of Object.entries(FORMATOS)) {
      const destino = path.join(SALIDA, `${nombre}-${ancho}.${formato}`);
      const { size } = await sharp(path.join(origen, `${nombre}.jpeg`))
        .resize({ width: ancho })
        .toFormat(formato, opciones)
        .toFile(destino);
      console.log(`${destino} ${Math.round(size / 1024)} KB`);
    }
  }
}
