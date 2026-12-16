/**
 * Publica en `public/geo/` la lista de departamentos y municipios de Colombia (DIVIPOLA, DANE).
 *
 * Por qué existe: el asistente de /solicitar (PUENTE_UI=v2) elige el municipio desde /api/geo/CO.
 * Con el manifiesto en "sin-publicar" esa pantalla no tiene datos y la persona no puede avanzar.
 * El formato lo decide `construirSnapshotGeo` (única fuente de verdad); este script solo trae las
 * filas de Datos Abiertos y vuelca los bytes que ese constructor devuelve.
 *
 * Fuente: https://www.datos.gov.co/resource/gdxc-w37w.json (DIVIPOLA, CC BY-SA 4.0, DANE).
 * No envía ningún dato de personas: solo descarga una lista pública.
 *
 * Uso: npx tsx scripts/geo/publicar-colombia.ts
 */
import { createHash } from "node:crypto";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { construirSnapshotGeo, type UnidadParaPublicar } from "../../src/core/geo/lectura";
import { construirRuta } from "../../src/core/geo/ruta";

const URL_MUNICIPIOS = "https://www.datos.gov.co/resource/gdxc-w37w.json?$limit=2000";
const DIRECTORIO_GEO = path.join(process.cwd(), "public", "geo");

const FilaSchema = z.object({
  cod_dpto: z.string().regex(/^\d{2}$/),
  dpto: z.string().min(1),
  cod_mpio: z.string().regex(/^\d{5}$/),
  nom_mpio: z.string().min(1),
});

async function descargarFilas() {
  const resp = await fetch(URL_MUNICIPIOS, { headers: { Accept: "application/json" } });
  if (!resp.ok) throw new Error(`Datos Abiertos DANE respondió ${resp.status}`);
  const crudo: unknown = await resp.json();
  if (!Array.isArray(crudo)) throw new Error("Respuesta inesperada del API DANE (no es un arreglo).");
  const filas = crudo.flatMap((item) => {
    const r = FilaSchema.safeParse(item);
    return r.success ? [r.data] : [];
  });
  // Colombia tiene ~1.120 municipios: una cifra muy menor es una descarga rota, no un país pequeño.
  if (filas.length < 1000) throw new Error(`Solo ${filas.length} municipios válidos: se aborta para no publicar datos incompletos.`);
  return filas;
}

async function main() {
  const filas = await descargarFilas();
  const unidades: UnidadParaPublicar[] = [];
  const deptos = new Map<string, string>();
  for (const f of filas) deptos.set(f.cod_dpto, f.dpto);
  for (const [cod, nombre] of deptos) unidades.push({ paisIso2: "CO", ruta: construirRuta("CO", cod), nombre });
  for (const f of filas) unidades.push({ paisIso2: "CO", ruta: construirRuta("CO", f.cod_dpto, f.cod_mpio), nombre: f.nom_mpio });

  // La versión es una huella de los datos: mismos datos, misma versión (caché "para siempre" válida).
  const huella = createHash("sha256").update(JSON.stringify(unidades)).digest("hex").slice(0, 10);
  const snapshot = construirSnapshotGeo({
    version: `co-${huella}`,
    generadoEn: new Date().toISOString(),
    unidades,
    fuentes: {
      CO: {
        fuente: "DANE, DIVIPOLA vía Datos Abiertos Colombia (datos.gov.co, conjunto gdxc-w37w)",
        licencia: "CC BY-SA 4.0",
        atribucion: "Departamento Administrativo Nacional de Estadística (DANE)",
      },
    },
  });

  // Versiones anteriores se retiran: el manifiesto solo apunta a la vigente.
  for (const entrada of await readdir(DIRECTORIO_GEO, { withFileTypes: true }).catch(() => [])) {
    if (entrada.isDirectory()) await rm(path.join(DIRECTORIO_GEO, entrada.name), { recursive: true, force: true });
  }
  for (const [ruta, contenido] of snapshot.archivos) {
    const destino = path.join(DIRECTORIO_GEO, ruta);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, contenido, "utf8");
  }
  await writeFile(path.join(DIRECTORIO_GEO, "manifiesto.json"), JSON.stringify(snapshot.manifiesto), "utf8");
  console.log(`Publicado ${snapshot.manifiesto.version}: ${deptos.size} departamentos, ${filas.length} municipios.`);
}

main().catch((e: Error) => {
  console.error("No se pudo publicar la geografía de Colombia:", e.message);
  process.exit(1);
});
