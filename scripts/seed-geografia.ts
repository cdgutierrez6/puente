/**
 * Seed de geografía Colombia (DIVIPOLA/DANE) desde Datos Abiertos.
 *
 * Fuente: https://www.datos.gov.co/resource/gdxc-w37w.json (dataset DIVIPOLA municipios).
 * Licencia: CC BY-SA 4.0 (DANE) — atribución requerida.
 *
 * Deriva los departamentos de los propios municipios (una sola llamada, sin adivinar
 * nombres de columnas de un 2º dataset). Idempotente (upsert). Falla claro si la API no responde.
 *
 * Uso: npm run seed:geo
 */
import { z } from "zod";
import { PrismaClient, TipoMunicipio } from "@prisma/client";

const prisma = new PrismaClient();

const URL_MUNICIPIOS = "https://www.datos.gov.co/resource/gdxc-w37w.json?$limit=2000";

/** Fila cruda del API (Socrata devuelve todo como string). */
const FilaSchema = z.object({
  cod_dpto: z.string().regex(/^\d{2}$/),
  dpto: z.string().min(1),
  cod_mpio: z.string().regex(/^\d{5}$/),
  nom_mpio: z.string().min(1),
  tipo_municipio: z.string().optional(),
  latitud: z.string().optional(),
  longitud: z.string().optional(),
});
type Fila = z.infer<typeof FilaSchema>;

function mapearTipo(tipo?: string): TipoMunicipio {
  const t = (tipo ?? "").toLowerCase();
  if (t.includes("no municipal")) return TipoMunicipio.AREA_NO_MUNICIPALIZADA;
  if (t.includes("isla")) return TipoMunicipio.ISLA;
  return TipoMunicipio.MUNICIPIO;
}

function parseFloatOrNull(s?: string): number | null {
  if (s == null || s.trim() === "") return null;
  // DANE entrega coordenadas con coma decimal (ej "6,246631"); normalizar a punto.
  const n = Number(s.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

async function descargar(): Promise<Fila[]> {
  let resp: Response;
  try {
    resp = await fetch(URL_MUNICIPIOS, { headers: { Accept: "application/json" } });
  } catch (err) {
    throw new Error(`No se pudo contactar Datos Abiertos DANE: ${(err as Error).message}`);
  }
  if (!resp.ok) {
    throw new Error(`Datos Abiertos DANE respondió ${resp.status} ${resp.statusText}`);
  }
  const crudo: unknown = await resp.json();
  if (!Array.isArray(crudo)) {
    throw new Error("Respuesta inesperada del API DANE (no es un arreglo).");
  }
  const filas: Fila[] = [];
  let descartadas = 0;
  for (const item of crudo) {
    const parsed = FilaSchema.safeParse(item);
    if (parsed.success) filas.push(parsed.data);
    else descartadas++;
  }
  if (descartadas > 0) {
    console.warn(`⚠️  ${descartadas} filas descartadas por formato inesperado.`);
  }
  if (filas.length === 0) {
    throw new Error("Cero municipios válidos descargados — abortando el seed.");
  }
  return filas;
}

async function main() {
  console.log("Descargando DIVIPOLA (municipios) de Datos Abiertos DANE…");
  const filas = await descargar();

  // Derivar departamentos únicos de los municipios.
  const deptos = new Map<string, string>();
  for (const f of filas) deptos.set(f.cod_dpto, f.dpto);

  console.log(`Sembrando ${deptos.size} departamentos…`);
  for (const [codDane, nombre] of deptos) {
    await prisma.departamento.upsert({
      where: { codDane },
      create: { codDane, nombre },
      update: { nombre },
    });
  }

  console.log(`Sembrando ${filas.length} municipios…`);
  let ok = 0;
  for (const f of filas) {
    await prisma.municipio.upsert({
      where: { codDane: f.cod_mpio },
      create: {
        codDane: f.cod_mpio,
        codDepto: f.cod_dpto,
        nombre: f.nom_mpio,
        tipo: mapearTipo(f.tipo_municipio),
        lat: parseFloatOrNull(f.latitud),
        lng: parseFloatOrNull(f.longitud),
      },
      update: {
        nombre: f.nom_mpio,
        tipo: mapearTipo(f.tipo_municipio),
        lat: parseFloatOrNull(f.latitud),
        lng: parseFloatOrNull(f.longitud),
      },
    });
    ok++;
    if (ok % 200 === 0) console.log(`  …${ok}/${filas.length}`);
  }

  console.log(`✅ Geografía sembrada: ${deptos.size} departamentos, ${ok} municipios.`);
  console.log("Fuente: DANE DIVIPOLA vía Datos Abiertos (CC BY-SA 4.0).");
}

main()
  .catch((e) => {
    console.error("❌ Seed de geografía falló:", e.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
