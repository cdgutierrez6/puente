// @ts-check
/**
 * Pasos del recorrido real (pedir ayuda, panel, sin conexión) que comparten los capítulos c6 y c7.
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

/** Ingreso fuera de cámara en la copia local, con la cuenta de ejemplo de la siembra. */
export async function entrarAlPanel(p, a) {
  const clave = process.env.DEMO_COORD_PASSWORD;
  if (!clave) throw new Error("Falta DEMO_COORD_PASSWORD (la de la siembra local)");
  await a.irA("/ingresar");
  await p.locator('input[type="email"]').fill(CORREO_COORDINADOR);
  await p.locator('input[type="password"]').fill(clave);
  await p.locator('form:has(input[type="password"]) button[type="submit"]').click();
  await p.waitForURL(/\/panel/, { timeout: 45000 });
  await a.irA("/panel?municipio=17001");
  await tarjetaDelCaso(p).waitFor({ timeout: 30000 });
}

/** El único caso de Manizales sin la etiqueta [Ejemplo] es el que se acaba de enviar. */
export const tarjetaDelCaso = (p) => p.locator("li.rounded-2xl").filter({ hasNotText: "[Ejemplo]" }).filter({ hasText: "MANIZALES" }).first();
