// @ts-check
/**
 * Pasos del recorrido real (pedir ayuda, panel, sin conexión) que comparten los capítulos c6, c7 y c8.
 * Solo corren contra una copia local sobre una base desechable "puente_video_*" sembrada con datos ficticios.
 */
import { ejecutar } from "./proc.mjs";
import { RAIZ } from "./config.mjs";

export const UA_IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";
/** Cuenta FICTICIA que crea prisma/seed-demo.ts (dominio .invalid); la clave llega por entorno, no está aquí. */
const CORREO_COORDINADOR = "coordinador.ejemplo@puente.invalid";

/** Deja la base como la sembró el demo (borra el caso de la toma anterior) y libera los límites de envío e ingreso. */
export async function restablecerSiembra(/** @type {string} */ baseDb) {
  const url = process.env.DATABASE_URL ?? "";
  if (!baseDb.startsWith("puente_video_") || !url.includes(`/${baseDb}`)) throw new Error(`restablecer datos: exporta DATABASE_URL apuntando a la base desechable "${baseDb}" (ver README)`);
  await ejecutar(process.execPath, ["node_modules/tsx/dist/cli.mjs", "prisma/seed-demo.ts", "--reset"], { cwd: RAIZ, env: { ...process.env, PUENTE_MODO: "demo" } });
  await ejecutar("docker", ["exec", "puente-db-test", "psql", "-U", "puente", "-d", baseDb, "-v", "ON_ERROR_STOP=1", "-c", "delete from rate_limit"]);
}

/**
 * La siembra declara su incidente como ejercicio y la app pone por ello una franja que dice "demostración".
 * En una base DESECHABLE se quita la marca (la franja del video ya dice "Datos ficticios" en todo momento).
 * Antes de resembrar se repone: la siembra se niega a convivir con un incidente que parezca real.
 */
export async function restablecerSinFranjaDeEjercicio(/** @type {string} */ baseDb) {
  const marcar = (/** @type {boolean} */ esEjercicio) => sql(baseDb, `update incidente set "esSimulacro"=${esEjercicio}`);
  await marcar(true);
  await restablecerSiembra(baseDb);
  await marcar(false);
}

/** Ejecuta SQL en una base desechable de video (se niega con cualquier otra). */
export async function sql(/** @type {string} */ baseDb, /** @type {string} */ consulta) {
  if (!baseDb.startsWith("puente_video_")) throw new Error(`sql: "${baseDb}" no es una base desechable de video`);
  await ejecutar("docker", ["exec", "puente-db-test", "psql", "-U", "puente", "-d", baseDb, "-v", "ON_ERROR_STOP=1", "-c", consulta]);
}

/**
 * Envuelve las acciones de una escena: FALLA si la pantalla usa la palabra que rebaja el proyecto a maqueta
 * (regla del dueño: se muestra el proyecto como es).
 * @param {NonNullable<import("./capitulo.mjs").Escena["acciones"]>} acciones
 * @returns {NonNullable<import("./capitulo.mjs").Escena["acciones"]>}
 */
export const revisada = (acciones) => async (p, a) => {
  await acciones(p, a);
  const hallado = (await p.locator("body").innerText()).match(/.{0,40}(\bdemo\b|demostraci[oó]n).{0,40}/i);
  if (hallado) throw new Error(`la pantalla dice "${hallado[0]}" (${p.url()})`);
};

/** @param {import("playwright").Page} p */
export const boton = (p, /** @type {RegExp} */ nombre) => p.getByRole("button", { name: nombre }).first();
/** @param {import("playwright").Page} p */
export const texto = (p, /** @type {RegExp} */ t) => p.getByText(t).first();

/** Deja instalado el service worker y guardado el país, fuera de cámara. */
export async function prepararSinConexion(p, a) {
  await a.irA("/en-tu-celular");
  await p.getByLabel("País para la pantalla sin conexión").selectOption("CO");
  await p.waitForFunction(() => navigator.serviceWorker.controller !== null, undefined, { timeout: 30000 });
  await a.irA("/sos/atrapado?pais=CO");
}

/** Asistente de solicitud: pasos 1 a 4 sin grabar. */
export async function hastaRevision(p, a) {
  await a.irA("/solicitar");
  await elegirLugar(p);
  const siguiente = async () => {
    await boton(p, /^Siguiente/).click();
    await p.waitForTimeout(700);
  };
  await siguiente();
  await boton(p, /^Agua/).click();
  await boton(p, /^Comida/).click();
  await siguiente();
  await siguiente();
  await siguiente();
}

async function elegirLugar(p) {
  await p.locator("select#pais").selectOption({ label: "Colombia" });
  await p.locator("select#departamento").selectOption({ label: "CALDAS" });
  await p.locator("select#municipio").selectOption({ label: "MANIZALES" });
}

/**
 * Envía el asistente ya en el paso de revisión y devuelve el enlace privado de seguimiento.
 * @param {import("playwright").Page} p
 */
export async function enlaceDeSeguimiento(p) {
  const enlace = p.locator('main a[href^="/seguimiento/"]');
  await enlace.waitFor({ timeout: 30000 });
  const ruta = await enlace.getAttribute("href");
  if (!ruta) throw new Error("la solicitud no devolvió enlace de seguimiento");
  return ruta;
}

/**
 * Ingreso fuera de cámara en la copia local. Por defecto, con la cuenta de coordinación ficticia de la
 * siembra; `correo` permite entrar con otra cuenta ficticia creada en la misma grabación (misma clave).
 */
export async function entrarAlPanel(p, a, correo = CORREO_COORDINADOR) {
  const clave = process.env.DEMO_COORD_PASSWORD;
  if (!clave) throw new Error("Falta DEMO_COORD_PASSWORD (la de la siembra local)");
  await a.irA("/ingresar");
  await p.locator('input[type="email"]').fill(correo);
  await p.locator('input[type="password"]').fill(clave);
  await p.locator('form:has(input[type="password"]) button[type="submit"]').click();
  await p.waitForURL(/\/panel/, { timeout: 45000 });
  await a.irA("/panel?municipio=17001");
  await tarjetaDelCaso(p).waitFor({ timeout: 30000 });
}

/** El único caso de Manizales sin la etiqueta [Ejemplo] es el que se acaba de enviar. */
export const tarjetaDelCaso = (p) => p.locator("li.rounded-2xl").filter({ hasNotText: "[Ejemplo]" }).filter({ hasText: "MANIZALES" }).first();
