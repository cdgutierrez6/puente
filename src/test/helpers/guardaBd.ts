/**
 * Guarda de la BD de pruebas.
 *
 * Los tests de integración crean y BORRAN filas (deleteMany por municipio, incidentes, usuarios).
 * Apuntados por error a la BD de desarrollo o a producción serían destructivos, y `dotenv`
 * carga `.env` automáticamente, así que el error es fácil de cometer. Por eso el setup aborta
 * ANTES de cualquier consulta si la URL no parece de pruebas.
 *
 * Regla: el NOMBRE de la BD contiene "test" Y el host es local (o corre en CI, donde el host es
 * el servicio del workflow). Función pura y sin efectos para poder probar los tres casos sin BD.
 */

export type ResultadoGuarda = { segura: true } | { segura: false; motivo: "URL_INVALIDA" | "NOMBRE_SIN_TEST" | "HOST_NO_LOCAL" };

const HOSTS_LOCALES = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function evaluarUrlDeTest(url: string, entorno: { CI?: string } = {}): ResultadoGuarda {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { segura: false, motivo: "URL_INVALIDA" };
  }
  const nombreBd = decodeURIComponent(parsed.pathname.replace(/^\//, "")).toLowerCase();
  if (!nombreBd.includes("test")) return { segura: false, motivo: "NOMBRE_SIN_TEST" };
  const enCi = entorno.CI === "true";
  if (!enCi && !HOSTS_LOCALES.has(parsed.hostname.toLowerCase())) return { segura: false, motivo: "HOST_NO_LOCAL" };
  return { segura: true };
}

const EXPLICACION: Record<Exclude<ResultadoGuarda, { segura: true }>["motivo"], string> = {
  URL_INVALIDA: "la URL de la BD no es válida",
  NOMBRE_SIN_TEST: 'el nombre de la BD no contiene "test"',
  HOST_NO_LOCAL: "el host de la BD no es localhost y no se está en CI",
};

/**
 * Lanza si la URL no es segura para tests de integración. El mensaje NUNCA incluye la URL
 * (lleva credenciales); solo el motivo y cómo arreglarlo.
 */
export function exigirBdDeTest(url: string, entorno: { CI?: string } = {}): void {
  const r = evaluarUrlDeTest(url, entorno);
  if (r.segura) return;
  throw new Error(
    `Tests de integración abortados: ${EXPLICACION[r.motivo]}. ` +
      "Define DATABASE_URL_TEST apuntando a una BD local cuyo nombre contenga 'test' " +
      "(p. ej. el servicio postgres-test de docker-compose.yml, base puente_test).",
  );
}
